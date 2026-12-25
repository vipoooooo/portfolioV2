import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contact } from "../../data/portfolio.data";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { takeInvite } from "../badge/invite";
import type { Box } from "../badge/sizes";
import Opening, { CALM, LATE, LATEST } from "./Opening";

interface Parts {
  playing: boolean;
  onWords: () => void;
  onTap: () => void;
  onBox: (box: Box) => void;
}
const { startOpening, scene, stopSound, loadFiles, partOf } = vi.hoisted(() => {
  const scene = { ready: Promise.resolve(), begin: vi.fn(), hurry: vi.fn(), turn: vi.fn(), stop: vi.fn() };
  return { scene, stopSound: vi.fn(), partOf: vi.fn(() => 0), loadFiles: vi.fn(), startOpening: vi.fn((parts: Parts) => (void parts, scene)) };
});
vi.mock("./scene", () => ({ startOpening }));
vi.mock("../badge/files", () => ({ loadFiles }));
vi.mock("../shared/files", async (whole) => ({ ...(await whole<object>()), partOf }));
vi.mock("../badge/sound", () => ({ makeSound: () => ({ stop: stopSound }) }));

/** The first test loads the parts of the scene, on a machine that may be busy. */
const SLOW = { timeout: 4000 };
let now = 0;

/** Everyone who looks whether something is in view. */
let sights: ((entry: { isIntersecting: boolean; intersectionRatio: number }) => void)[] = [];
const see = (ratio: number) => act(() => sights.forEach((sight) => sight({ isIntersecting: ratio > 0, intersectionRatio: ratio })));
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));
const parts = () => startOpening.mock.lastCall![0];
const Address = () => {
  const { pathname, hash } = useLocation();
  return <output>{pathname + hash}</output>;
};
const arrive = async () => {
  const page = render(<MemoryRouter><Opening /><Address /></MemoryRouter>);
  see(1);
  await waitFor(() => expect(scene.begin).toHaveBeenCalled(), SLOW);
  await waitFor(() => screen.getByRole("button", { name: "Turn my card over" }));
  act(() => parts().onBox({ x: 100, y: 50, width: 300, height: 440 }));
  return page;
};
const back = () => screen.queryByRole("dialog", { name: "Let’s talk" });
/** The choices are there, and `later` milliseconds have gone by since. */
const wait = async (later = CALM + 1) => {
  await waitFor(() => expect(document.activeElement).toBe(back() ?? "the choices"), SLOW);
  now += later;
};
const tapCard = async () => {
  act(() => parts().onTap());
  await wait();
};

beforeEach(() => {
  stubBrowser();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  sights = [];
  vi.stubGlobal("IntersectionObserver", class {
    see: (typeof sights)[number];
    constructor(callback: (entries: unknown[]) => void) {
      this.see = (entry) => callback([entry]);
      sights.push(this.see);
    }
    observe() {}
    disconnect() {
      sights = sights.filter((one) => one !== this.see);
    }
  });
  for (const mock of [startOpening, stopSound, scene.begin, scene.turn, scene.stop]) mock.mockClear();
  partOf.mockReturnValue(0);
  loadFiles.mockReset().mockResolvedValue({});
  takeInvite();
});
afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("Opening", () => {
  it("leaves the talking to the card, and still says who this is to a screen reader", async () => {
    await arrive();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Hi, I’m Viphou.");
    // The way to write is on the back of the card.
    expect(screen.queryByRole("link", { name: "Get in touch" })).toBeNull();
    expect(parts().playing).toBe(false);
    expect(scene.begin).toHaveBeenCalledOnce();
    expect(back()).toBeNull();
  });

  it("turns the card over when it is tapped, and only then offers the choices", async () => {
    await arrive();
    act(() => parts().onTap());
    expect(scene.turn).toHaveBeenLastCalledWith(true);
    // The same tap must not press what comes to lie below the finger.
    expect(back()).toBeNull();
    await wait();
    expect([...back()!.querySelectorAll("a, button")].map((one) => one.textContent)).toEqual([
      "Get in touch", "Make your own card", "LinkedIn", "Telegram", "Close",
    ]);
  });

  it("does not take the last of many quick taps for a choice", async () => {
    await arrive();
    act(() => parts().onTap());
    await wait(CALM - 10);
    fireEvent.click(screen.getByRole("link", { name: "Make your own card" }));
    expect(screen.getByRole("status").textContent).toBe("/");
    expect(back()).not.toBeNull();
  });

  it("goes on to the card on Play, ready to be written on", async () => {
    await arrive();
    await tapCard();
    fireEvent.click(screen.getByRole("link", { name: "Make your own card" }));
    expect(screen.getByRole("status").textContent).toBe("/play#badge");
    expect(back()).toBeNull();
    expect(takeInvite()).toBe(true);
    expect(takeInvite()).toBe(false);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["Close", () => fireEvent.click(screen.getByRole("button", { name: "Close" }))],
    ["a click beside it", () => fireEvent.click(document.body)],
    ["scrolling on", () => see(0.3)],
  ])("turns it back with %s", async (_, leave) => {
    await arrive();
    await tapCard();
    leave();
    await settle();
    expect(back()).toBeNull();
    expect(scene.turn).toHaveBeenLastCalledWith(false);
    expect(takeInvite()).toBe(false);
  });

  it("can be turned over without a pointer, and gives the focus back", async () => {
    await arrive();
    const button = screen.getByRole("button", { name: "Turn my card over" });
    button.focus();
    fireEvent.click(button);
    await wait();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(window, { key: "Escape" });
    await settle();
    expect(document.activeElement).toBe(button);
  });

  it("does not bring out the hidden button after a tap on the card", async () => {
    await arrive();
    await tapCard();
    fireEvent.click(document.body);
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  it("keeps the words when the card cannot be shown", async () => {
    loadFiles.mockRejectedValue(new Error("offline"));
    const { container } = render(<MemoryRouter><Opening /></MemoryRouter>);
    see(1);
    await waitFor(() => expect(container.querySelector("canvas")!.hidden).toBe(true), SLOW);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Get in touch" }).getAttribute("href")).toBe(`mailto:${contact.email}`);
    expect(screen.queryByRole("button", { name: "Turn my card over" })).toBeNull();
  });

  it("tries again for whoever asks", async () => {
    loadFiles.mockRejectedValueOnce(new Error("offline"));
    render(<MemoryRouter><Opening /></MemoryRouter>);
    see(1);
    const again = await screen.findByRole("button", { name: "Try my card again" }, SLOW);
    fireEvent.click(again);
    see(1);
    await waitFor(() => expect(scene.begin).toHaveBeenCalled(), SLOW);
    expect(screen.queryByRole("link", { name: "Get in touch" })).toBeNull();
  });

  it("says who this is to people who wait long, until the card is there", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let come: (files: unknown) => void = () => {};
    loadFiles.mockReturnValue(new Promise((done) => (come = done)));
    const { container } = render(<MemoryRouter><Opening /></MemoryRouter>);
    see(1);
    const room = container.querySelector<HTMLElement>("[data-intro]")!;
    expect(room.dataset.late).toBeUndefined();
    await act(async () => void (await vi.advanceTimersByTimeAsync(LATE)));
    expect(room.dataset.late).toBe("");
    expect(screen.getByRole("link", { name: "Get in touch" })).toBeTruthy();
    vi.useRealTimers();
    await act(async () => come({}));
    await settle();
    expect(scene.begin).toHaveBeenCalledOnce();
    expect(room.dataset.late).toBeUndefined();
  });

  it("does not start talking when the card is nearly there", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    loadFiles.mockReturnValue(new Promise(() => {}));
    partOf.mockReturnValue(0.8);
    const { container } = render(<MemoryRouter><Opening /></MemoryRouter>);
    see(1);
    const room = container.querySelector<HTMLElement>("[data-intro]")!;
    await act(async () => void (await vi.advanceTimersByTimeAsync(LATE)));
    expect(room.dataset.late).toBeUndefined();
    await act(async () => void (await vi.advanceTimersByTimeAsync(LATEST - LATE)));
    expect(room.dataset.late).toBe("");
    vi.useRealTimers();
  });

  it("offers to turn the card only once it hangs there", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let hang: () => void = () => {};
    scene.ready = new Promise<void>((done) => (hang = done));
    render(<MemoryRouter><Opening /></MemoryRouter>);
    see(1);
    await act(async () => void (await vi.advanceTimersByTimeAsync(LATE)));
    vi.useRealTimers();
    await settle();
    expect(startOpening).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Turn my card over" })).toBeNull();
    await act(async () => hang());
    await settle();
    expect(screen.getByRole("button", { name: "Turn my card over" })).toBeTruthy();
    scene.ready = Promise.resolve();
  });

  it("hangs up a new card when the phone took the picture away, but not for ever", async () => {
    const { container } = await arrive();
    const canvas = () => container.querySelector("canvas")!;
    const lose = async () => {
      act(() => void canvas().dispatchEvent(new Event("webglcontextlost")));
      see(1);
      await settle();
    };
    await lose();
    await waitFor(() => expect(scene.begin).toHaveBeenCalledTimes(2), SLOW);
    expect(scene.stop).toHaveBeenCalledOnce();
    await lose();
    await waitFor(() => expect(scene.begin).toHaveBeenCalledTimes(3), SLOW);
    await lose();
    expect(canvas().hidden).toBe(true);
    expect(scene.stop).toHaveBeenCalledTimes(3);
  });

  it("asks first where data is dear", async () => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    render(<MemoryRouter><Opening /></MemoryRouter>);
    see(1);
    await settle();
    expect(loadFiles).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Show my card" }));
    see(1);
    await waitFor(() => expect(scene.begin).toHaveBeenCalled(), SLOW);
    Reflect.deleteProperty(navigator, "connection");
  });

  it("lets the light go on below the first screen, without a mask", async () => {
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(1000);
    const { container } = await arrive();
    const canvas = container.querySelector("canvas")!;
    expect(parseFloat(canvas.style.height)).toBe(1600);
    expect(getComputedStyle(canvas).maskImage || "none").toBe("none");
  });

  it("is cleared away with the page", async () => {
    const { unmount } = await arrive();
    unmount();
    expect(scene.stop).toHaveBeenCalledOnce();
    expect(stopSound).toHaveBeenCalledOnce();
  });
});
