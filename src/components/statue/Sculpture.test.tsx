import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Aim, Status, Tag } from "./scene";
import Sculpture from "./Sculpture";

interface Parts {
  still: boolean;
  onStatus: (status: Status) => void;
  onTag: (tag: Tag | null) => void;
  onAim: (aim: Aim | null) => void;
  onOpen: (project: string) => void;
  sound: { mute: (muted: boolean) => void };
}
const { startScene, controls } = vi.hoisted(() => {
  const controls = {
    setTool: vi.fn(), strike: vi.fn(), mend: vi.fn(), release: vi.fn(), stop: vi.fn(),
    setMoon: vi.fn(), shake: vi.fn(),
  };
  return { controls, startScene: vi.fn((parts: Parts) => (void parts, controls)) };
});
const loadModel = vi.hoisted(() => vi.fn());
vi.mock("./scene", () => ({ startScene }));
vi.mock("./model", () => ({ loadModel }));

/** The section scrolls close enough to load. */
let near: () => void;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 30))));
const arrive = async () => {
  act(() => near());
  await settle();
};
const button = (name: RegExp | string) => screen.queryByRole("button", { name });

const prepare = (reducedMotion = false) => {
  stubBrowser({ reducedMotion });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        near = () => callback([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {}
    }
  );
};

beforeEach(() => {
  prepare();
  startScene.mockClear();
  Object.values(controls).forEach((control) => control.mockClear());
  loadModel.mockReset().mockResolvedValue({});
});

afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("Sculpture", () => {
  it("loads only when someone gets near, and is cleared away with the page", async () => {
    const { unmount } = render(<Sculpture />, { wrapper: MemoryRouter });
    await settle();
    expect(loadModel).not.toHaveBeenCalled();
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    unmount();
    expect(controls.stop).toHaveBeenCalledOnce();
  });

  it("switches between the hammer and the hand", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    const hammer = screen.getByRole("radio", { name: "Hammer" });
    const hand = screen.getByRole("radio", { name: "Hand" });
    expect((hammer as HTMLInputElement).checked).toBe(true);
    await userEvent.click(hand);
    expect((hand as HTMLInputElement).checked).toBe(true);
    expect(controls.setTool).toHaveBeenLastCalledWith("hand");
  });

  it("can be hit without a mouse", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    button(/^Hit the bust/)!.focus();
    await userEvent.keyboard("{Enter}");
    expect(controls.strike).toHaveBeenCalledOnce();
  });

  it("says how many pieces there are, and offers to mend it", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    act(() => startScene.mock.calls[0][0].onStatus({ parts: 12, spilled: false }));
    expect(screen.getByRole("status").textContent).toBe("In 12 pieces");
    await userEvent.click(button("Put me back together")!);
    expect(controls.mend).toHaveBeenCalledOnce();
    act(() => startScene.mock.calls[0][0].onStatus({ parts: 1, spilled: false }));
    expect(screen.getByRole("status").textContent).toBe("In one piece");
  });

  it("says what each tool does", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    await userEvent.click(screen.getByRole("radio", { name: "Bowling ball" }));
    expect(controls.setTool).toHaveBeenLastCalledWith("ball");
    expect(button(/^Throw the ball/)).not.toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: "Feather" }));
    expect(button(/^Tickle/)).not.toBeNull();
  });

  it("holds the ball for as long as the key is down, and shows how hard it will fly", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    await userEvent.click(screen.getByRole("radio", { name: "Bowling ball" }));
    button(/^Throw the ball/)!.focus();
    const user = userEvent.setup();
    await user.keyboard("{Enter>5}");
    expect(controls.strike).toHaveBeenCalledOnce();
    expect(controls.release).not.toHaveBeenCalled();
    await user.keyboard("{/Enter}");
    expect(controls.release).toHaveBeenLastCalledWith(true);

    const ring = screen.getByTestId("aim");
    const { onAim } = startScene.mock.calls[0][0];
    onAim({ x: 200, y: 100, power: 0.75 });
    expect(ring.hasAttribute("data-on")).toBe(true);
    expect(ring.style.getPropertyValue("--left")).toBe("25");
    onAim(null);
    expect(ring.hasAttribute("data-on")).toBe(false);
  });

  it("says what every button does", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    for (const control of [...screen.getAllByRole("radio"), button("Put me back together")!, button("Moon gravity")!, button("Sound")!]) {
      await userEvent.hover(control);
      expect(screen.getByRole("tooltip").textContent).not.toBe("");
      await userEvent.unhover(control);
      expect(screen.queryByRole("tooltip")).toBeNull();
    }
  });

  it("switches gravity to the moon and back", async () => {
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    await userEvent.click(button("Moon gravity")!);
    expect(controls.setMoon).toHaveBeenLastCalledWith(true);
    expect(button("Moon gravity")!.getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(button("Moon gravity")!);
    expect(controls.setMoon).toHaveBeenLastCalledWith(false);
  });

  it("names the project of a block, and opens it", async () => {
    const Where = () => <output>{useLocation().pathname}</output>;
    render(<><Sculpture /><Where /></>, { wrapper: MemoryRouter });
    await arrive();
    const { onTag, onOpen, onStatus } = startScene.mock.calls[0][0];
    act(() => onStatus({ parts: 9, spilled: true }));
    expect(screen.getAllByRole("status")[0].textContent).toContain("blocks fell out");
    act(() => onTag({ project: "filelog", x: 40, y: 60, tapped: true }));
    const link = screen.getByRole("link", { name: "See Filelog" });
    expect(link.getAttribute("href")).toBe("/project/filelog");
    act(() => onTag(null));
    expect(screen.queryByRole("link")).toBeNull();
    act(() => onOpen("smartnas"));
    expect(document.querySelector("output:last-of-type")!.textContent).toBe("/project/smartnas");
  });

  it("remembers that someone turned the sound off", async () => {
    localStorage.clear();
    const { unmount } = render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    const sound = () => screen.getByRole("button", { name: "Sound" });
    const mute = vi.spyOn(startScene.mock.calls[0][0].sound, "mute");
    expect(sound().getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(sound());
    expect(mute).toHaveBeenLastCalledWith(true);
    expect(sound().getAttribute("aria-pressed")).toBe("false");
    unmount();
    render(<Sculpture />, { wrapper: MemoryRouter });
    expect(sound().getAttribute("aria-pressed")).toBe("false");
    localStorage.clear();
  });

  it("keeps its place when it does not come, and tries again", async () => {
    loadModel.mockRejectedValueOnce(new Error("offline"));
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("does not start after the page has been left", async () => {
    const { unmount } = render(<Sculpture />, { wrapper: MemoryRouter });
    act(() => near());
    unmount();
    await settle();
    expect(startScene).not.toHaveBeenCalled();
  });

  it("passes on that someone prefers less motion", async () => {
    restoreBrowser();
    prepare(true);
    render(<Sculpture />, { wrapper: MemoryRouter });
    await arrive();
    expect(startScene.mock.calls[0][0].still).toBe(true);
  });
});
