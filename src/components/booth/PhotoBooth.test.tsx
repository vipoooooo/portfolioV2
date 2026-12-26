import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Trouble } from "./camera";
import PhotoBooth from "./PhotoBooth";
import { FILMS, FIRST } from "./films";
import type { Phase } from "./session";

interface Parts {
  still: boolean;
  onPhase: (phase: Phase, taken: number) => void;
  onTrouble: (trouble: Trouble) => void;
  film: number;
  onPlaces: (places: Record<string, { x: number; y: number; width: number; height: number }>) => void;
  onFilm: (film: number) => void;
  onMaker: () => void;
  onPrinted: (slot: number, strip: Promise<HTMLCanvasElement>) => void;
  onView: (strips: number, stop: 0 | 1 | null) => void;
  onSave: (slots: number[]) => void;
  onHover: (button: boolean) => void;
  onHeld: (held: "hand" | "over" | null) => void;
  onThrown: (slot: number) => void;
  onLineup: (strips: { slot: number; chosen: boolean }[] | null) => void;
}
const { startScene, controls, stopSound, loadFiles, saveStrip, toFile } = vi.hoisted(() => {
  const controls = { press: vi.fn(), release: vi.fn(), begin: vi.fn(), leave: vi.fn(), fit: vi.fn(), stop: vi.fn(), save: vi.fn(), setFilm: vi.fn(), lookAway: vi.fn(), point: vi.fn(), toss: vi.fn(), lift: vi.fn(), toggle: vi.fn(), putBack: vi.fn(), say: vi.fn(), grab: vi.fn() };
  return {
    controls, stopSound: vi.fn(), loadFiles: vi.fn(), saveStrip: vi.fn(), toFile: vi.fn(),
    startScene: vi.fn((parts: Parts) => (void parts, controls)),
  };
});
vi.mock("./scene", () => ({ startScene }));
vi.mock("./model", () => ({ loadFiles }));
vi.mock("./sound", () => ({ makeSound: () => ({ stop: stopSound, unlock: vi.fn(), hush: vi.fn() }) }));
vi.mock("./save", () => ({ saveStrips: saveStrip, toFile, nameFor: (i: number, all: number) => (all > 1 ? `strip-${i + 1}.jpg` : "strip.jpg") }));

let near: () => void;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 30))));
const parts = () => startScene.mock.lastCall![0];
const spot = { x: 50, y: 50, width: 60, height: 60 };
const said = () => controls.say.mock.lastCall![0];
const arrive = async (alone = false) => {
  render(<PhotoBooth alone={alone} />);
  act(() => near());
  await settle();
  act(() => parts().onPlaces(Object.fromEntries(["button", "dial", "save", "look", "strips", "maker"].map((name) => [name, spot]))));
};
const finish = () => {
  act(() => parts().onPhase("done", 4));
  act(() => parts().onView(1, 1));
  act(() => parts().onPrinted(0, Promise.resolve(document.createElement("canvas"))));
};

const prepare = (reducedMotion = false) => {
  stubBrowser({ reducedMotion });
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      near = () => callback([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  });
};
const file = new File(["x"], "photo-strip.jpg");
beforeEach(() => {
  prepare();
  HTMLImageElement.prototype.decode = async () => {};
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  for (const mock of [startScene, stopSound, ...Object.values(controls)]) mock.mockClear();
  loadFiles.mockReset().mockResolvedValue({});
  saveStrip.mockReset().mockResolvedValue("saved");
  toFile.mockReset().mockResolvedValue(file);
});
afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("PhotoBooth", () => {
  it("loads only when someone gets near, never asks by itself, and is cleared away", async () => {
    const { unmount } = render(<PhotoBooth />);
    await settle();
    expect(loadFiles).not.toHaveBeenCalled();
    act(() => near());
    await settle();
    expect(startScene).toHaveBeenCalledOnce();
    expect(controls.begin).not.toHaveBeenCalled();
    // The machine says it all until someone uses it.
    expect(screen.queryByText(/no retakes|Press the big button/)).toBeNull();
    unmount();
    expect(controls.stop).toHaveBeenCalledOnce();
    expect(stopSound).toHaveBeenCalledOnce();
  });

  it("keeps its place when it does not come, and tries again", async () => {
    loadFiles.mockRejectedValueOnce(new Error("offline"));
    render(<PhotoBooth />);
    act(() => near());
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    act(() => near());
    await settle();
    expect(startScene).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("flashes softly for people who asked for less motion", async () => {
    prepare(true);
    await arrive();
    expect(parts().still).toBe(true);
  });

  it("can be used with the keyboard alone, and by screen readers", async () => {
    await arrive();
    const button = screen.getByRole("button", { name: "Take four photos" });
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.keyDown(button, { key: "Enter", repeat: true });
    expect(controls.press).toHaveBeenCalledOnce();
    fireEvent.keyUp(button, { key: "Enter" });
    expect(controls.release).toHaveBeenCalledOnce();
    fireEvent.click(button);
    expect(controls.begin).toHaveBeenCalledOnce();
  });

  it("does not lose the first click of a mouse when the button has the focus, as it does in full screen", async () => {
    await arrive();
    const button = screen.getByRole("button", { name: "Take four photos" });
    // The mouse presses the machine itself, and that takes the focus away from here.
    fireEvent.blur(button);
    expect(controls.release).not.toHaveBeenCalled();
    // A key that is still down is let go of.
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.blur(button);
    expect(controls.release).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("asks for a film while the glass is a mirror", async () => {
    await arrive();
    act(() => parts().onPhase("ready", 0));
    expect(screen.getByRole("status").textContent).toMatch(/camera is on.*dial/i);
    fireEvent.click(screen.getByRole("button", { name: "Take them now" }));
    expect(controls.begin).toHaveBeenCalledOnce();
  });

  it("counts the photos, and says how to stop only to whoever reaches for the button", async () => {
    await arrive();
    act(() => parts().onPhase("posing", 1));
    expect(screen.getByRole("status").textContent).toMatch(/1 of 4 photos taken/);
    expect(said().text).toBe("1 of 4 photos taken");
    act(() => parts().onHover(true));
    expect(said().text).toBe("Click again to stop");
    act(() => parts().onHover(false));
    expect(said().text).toBe("1 of 4 photos taken");
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(controls.begin).toHaveBeenCalledOnce();
  });

  it.each([["refused", /said no/], ["none", /can’t find a camera/], ["busy", /camera is busy/]] as const)(
    "says what helps when the camera is %s, and the big button tries again",
    async (trouble, words) => {
      await arrive();
      act(() => parts().onTrouble(trouble));
      expect(screen.getByRole("status").textContent).toMatch(words);
      expect(said().text).toMatch(words);
      fireEvent.click(screen.getByRole("button", { name: "Take four photos" }));
      expect(controls.begin).toHaveBeenCalledOnce();
      act(() => parts().onPhase("asking", 0));
      expect(screen.getByRole("status").textContent).toMatch(/stay on your device/);
    }
  );

  it("only has Stop and Save while they do something", async () => {
    await arrive();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    act(() => parts().onPlaces({ button: spot, save: spot }));
    expect(screen.queryByRole("button", { name: /Save/ })).toBeNull();
    act(() => parts().onPhase("posing", 0));
    expect(screen.queryByRole("button", { name: /Save/ })).toBeNull();
    finish();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("saves the strip, and starts again", async () => {
    await arrive();
    finish();
    fireEvent.click(screen.getByRole("button", { name: "Save the strip" }));
    expect(controls.save).toHaveBeenCalledOnce();
    act(() => parts().onSave([0]));
    await waitFor(() => expect(saveStrip).toHaveBeenCalledOnce());
    expect(saveStrip.mock.lastCall![0].map(({ name }: File) => name)).toEqual(["strip.jpg"]);
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/to your downloads/));
    fireEvent.click(screen.getByRole("button", { name: "Take four more" }));
    expect(controls.begin).toHaveBeenCalledOnce();
  });

  it("has a way to each strip and to each half of the machine without a finger", async () => {
    await arrive();
    finish();
    act(() => parts().onView(2, 1));
    act(() => parts().onPrinted(1, Promise.resolve(document.createElement("canvas"))));
    fireEvent.click(screen.getByRole("button", { name: "Save all strips" }));
    expect(controls.save).toHaveBeenCalledOnce();
    act(() => parts().onSave([0, 1]));
    await waitFor(() => expect(saveStrip.mock.lastCall![0]).toHaveLength(2));
    const second = screen.getByRole("button", { name: "Throw away strip 2 of 2" });
    act(() => second.focus());
    expect(controls.point).toHaveBeenLastCalledWith(1);
    fireEvent.click(second);
    expect(controls.toss).toHaveBeenCalledExactlyOnceWith(1);
    fireEvent.click(screen.getByRole("button", { name: "Back to the camera" }));
    expect(controls.lookAway).toHaveBeenCalledOnce();
  });

  it("has all strips selected at first, and one button that says what it saves", async () => {
    await arrive();
    finish();
    act(() => parts().onView(2, 1));
    const hold = (...chosen: boolean[]) => act(() => parts().onLineup(chosen.map((one, slot) => ({ slot, chosen: one }))));
    hold(true, true);
    const save = screen.getByRole("button", { name: "Save all" });
    expect(document.activeElement).toBe(save);
    // The machine and the arrow in the corner wait behind the dark.
    expect(screen.queryByRole("button", { name: "Fill the screen" })).toBeNull();
    const [first] = screen.getAllByRole("checkbox", { checked: true });
    // The end of the tap that opened it leaves nothing out.
    fireEvent.click(first);
    expect(controls.toggle).not.toHaveBeenCalled();
    await act(() => new Promise((done) => setTimeout(done, 460)));
    fireEvent.click(first);
    expect(controls.toggle).toHaveBeenCalledWith(0);
    hold(false, true);
    expect(screen.getByText("1 of 2 selected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save selected" }));
    expect(controls.save).toHaveBeenCalledOnce();
    hold(false, false);
    expect((screen.getByRole("button", { name: "Save selected" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(first, { key: "Escape" });
    expect(controls.putBack).toHaveBeenCalledOnce();
    act(() => parts().onLineup(null));
    expect(screen.getByRole("button", { name: "Fill the screen" })).toBeTruthy();
  });

  it("holds up a single strip without anything to select", async () => {
    await arrive();
    finish();
    act(() => parts().onLineup([{ slot: 0, chosen: true }]));
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
    await act(() => new Promise((done) => setTimeout(done, 460)));
    fireEvent.click(screen.getByRole("button", { name: "Put it back" }));
    expect(controls.putBack).toHaveBeenCalledOnce();
  });

  it("keeps quick taps on the dial to itself, so that Safari does not zoom instead", async () => {
    await arrive();
    const grip = screen.getByRole("slider", { name: "Film" }).nextElementSibling!;
    const touch = new Event("touchstart", { bubbles: true, cancelable: true });
    grip.dispatchEvent(touch);
    expect(touch.defaultPrevented).toBe(true);
  });

  it("has a dial for the film that says its name", async () => {
    await arrive();
    const dial = screen.getByRole("slider", { name: "Film" });
    expect(parts().film).toBe(FIRST);
    expect(dial.getAttribute("aria-valuetext")).toContain(FILMS[FIRST].name);
    fireEvent.change(dial, { target: { value: "0" } });
    expect(controls.setFilm).toHaveBeenCalledWith(0);
    act(() => parts().onFilm(0));
    expect(dial.getAttribute("aria-valuetext")).toContain("Mono");
    // The sign goes on saying what to do; the label below the dial has the name.
    expect(said().text).toBe("Press the big button");
  });

  it("fills the screen with the arrow in the corner, and lets go of it with the same one", async () => {
    prepare(true);
    await arrive();
    expect(said().full).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Fill the screen" }));
    expect(said().full).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Back to the page" }));
    expect(said().full).toBe(false);
    // On Play the name is only a name.
    expect(screen.queryByRole("link", { name: /Viphou/ })).toBeNull();
  });

  it("leads to the portfolio from a page of its own, and has nothing to fill there", async () => {
    await arrive(true);
    expect(screen.getByRole("heading", { level: 1, name: "Photo booth" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Fill the screen" })).toBeNull();
    const way = screen.getByRole("link", { name: "Manufactured by Viphou. See my portfolio" });
    expect(way.getAttribute("href")).toBe("/");
    const went = vi.fn((event: Event) => event.preventDefault());
    way.addEventListener("click", went);
    act(() => parts().onMaker());
    expect(went).toHaveBeenCalledOnce();
  });

  it("still has a way to the portfolio when the machine does not come", async () => {
    loadFiles.mockRejectedValue(new Error("offline"));
    render(<PhotoBooth alone />);
    act(() => near());
    await settle();
    expect(screen.getByRole("link", { name: "See my portfolio" })).toBeTruthy();
  });

  it("fills the screen, and goes back with Escape", async () => {
    prepare(true);
    await arrive();
    const card = screen.getByRole("group", { name: "Photo booth" });
    fireEvent.click(screen.getByRole("button", { name: "Fill the screen" }));
    expect(card.dataset.full).toBe("");
    expect(document.documentElement.style.overflow).toBe("hidden");
    fireEvent(card, new Event("cancel", { cancelable: true }));
    expect(card.dataset.full).toBeUndefined();
    expect(document.documentElement.style.overflow).toBe("");
    expect(startScene).toHaveBeenCalledOnce();
  });
});
