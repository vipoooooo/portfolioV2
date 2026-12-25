import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Touch } from "../cabin/scene";
import type { Trouble } from "./camera";
import PhotoBooth from "./PhotoBooth";
import type { Phase } from "./session";

interface Parts {
  still: boolean;
  onPhase: (phase: Phase, taken: number) => void;
  onTrouble: (trouble: Trouble) => void;
  onPlace: (place: { x: number; y: number; width: number; height: number }) => void;
  onPrinted: (strip: HTMLCanvasElement) => void;
  onSave: () => void;
}
interface CabinParts {
  onPhase: (phase: string, taken: number) => void;
  onTouch: (touches: Touch[]) => void;
  onPrinted: (print: HTMLCanvasElement) => void;
}
const { startScene, startCabin, cabin, hall, play, controls, stopSound, loadFiles, saveStrip, toFile } = vi.hoisted(() => {
  const controls = { press: vi.fn(), release: vi.fn(), begin: vi.fn(), leave: vi.fn(), fit: vi.fn(), machine: {} };
  const cabin = { touch: vi.fn(), hold: vi.fn(), begin: vi.fn(), change: vi.fn(), stick: vi.fn(), fit: vi.fn(), ready: Promise.resolve(), machine: { stop: vi.fn() } };
  return {
    controls, cabin, stopSound: vi.fn(), play: vi.fn(), startCabin: vi.fn((parts: CabinParts) => (void parts, cabin)),
    hall: { at: 0, turned: (at: number) => void at, turn: vi.fn(), stop: vi.fn(), fit: vi.fn(), stand: vi.fn(), put: vi.fn() }, loadFiles: vi.fn(), saveStrip: vi.fn(), toFile: vi.fn(),
    startScene: vi.fn((parts: Parts) => (void parts, controls)),
  };
});
vi.mock("./scene", () => ({ startScene }));
vi.mock("./model", () => ({ loadFiles }));
vi.mock("./sound", () => ({ makeSound: () => ({ stop: stopSound, play, unlock: vi.fn(), hush: vi.fn() }) }));
vi.mock("./hall", () => ({
  makeHall: ({ onTurn }: { onTurn: (at: number) => void }) => {
    hall.turn.mockImplementation((next: number) => {
      hall.at = next;
      onTurn(next);
      return true;
    });
    return hall;
  },
}));
vi.mock("../cabin/scene", () => ({ startScene: startCabin, hangPrints: async () => ({}) }));
vi.mock("../cabin/room", () => ({ loadFiles: async () => ({}) }));
vi.mock("./save", () => ({ saveStrip, toFile }));

let near: () => void;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 30))));
const parts = () => startScene.mock.lastCall![0];
const arrive = async () => {
  render(<PhotoBooth />);
  act(() => near());
  await settle();
  act(() => parts().onPlace({ x: 50, y: 50, width: 60, height: 60 }));
};
const finish = () => {
  act(() => parts().onPhase("done", 4));
  act(() => parts().onPrinted(document.createElement("canvas")));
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
const file = new File(["x"], "photo-strip.png");
beforeEach(() => {
  prepare();
  hall.at = 0;
  HTMLImageElement.prototype.decode = async () => {};
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  for (const mock of [startScene, stopSound, hall.stop, play, startCabin, controls.press, controls.release, controls.begin, controls.leave, cabin.touch]) mock.mockClear();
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
    expect(hall.stop).toHaveBeenCalledOnce();
    expect(stopSound).toHaveBeenCalledOnce();
  });

  it("disappears when it cannot be shown", async () => {
    loadFiles.mockRejectedValue(new Error("offline"));
    const { container } = render(<PhotoBooth />);
    act(() => near());
    await settle();
    expect(container.childElementCount).toBe(0);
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

  it("says which photo is next, and can be stopped", async () => {
    await arrive();
    act(() => parts().onPhase("posing", 1));
    expect(screen.getByRole("status").textContent).toMatch(/Photo 2 of 4/);
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(controls.leave).toHaveBeenCalledOnce();
  });

  it.each([["refused", /said no/], ["none", /can’t find a camera/], ["busy", /camera is busy/]] as const)(
    "only offers to try again when the camera is %s",
    async (trouble, words) => {
      await arrive();
      act(() => parts().onTrouble(trouble));
      expect(screen.getByRole("status").textContent).toMatch(words);
      expect(screen.queryByRole("button", { name: /drawn|sit in/i })).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(controls.begin).toHaveBeenCalledOnce();
      act(() => parts().onPhase("asking", 0));
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    }
  );

  it("saves the strip from the button and from the strip itself, and starts again", async () => {
    await arrive();
    finish();
    fireEvent.click(screen.getByRole("button", { name: "Save the strip" }));
    await waitFor(() => expect(saveStrip).toHaveBeenCalledWith(file));
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/in your downloads/));
    act(() => parts().onSave());
    await waitFor(() => expect(saveStrip).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole("button", { name: "Take four more" }));
    expect(controls.begin).toHaveBeenCalledOnce();
    act(() => parts().onPhase("asking", 0));
    expect(screen.queryByRole("button", { name: "Save the strip" })).toBeNull();
  });

  it("turns to the second booth, with a sound, where every key can be pressed", async () => {
    await arrive();
    fireEvent.click(screen.getByRole("button", { name: "Turn to the other booth" }));
    expect(play).toHaveBeenCalledWith("roll");
    expect(screen.queryByRole("button", { name: "Take four photos" })).toBeNull();
    const { onTouch, onPhase, onPrinted } = startCabin.mock.lastCall![0];
    act(() => onTouch([{ id: "start", label: "Touch to start", x: 0, y: 0, width: 90, height: 60 }]));
    fireEvent.click(screen.getByRole("button", { name: "Touch to start" }));
    expect(cabin.touch).toHaveBeenCalledWith("start");
    act(() => onPhase("posing", 2));
    expect(screen.getByRole("status").textContent).toMatch(/Photo 3 of 6/);
    expect(screen.getByRole("button", { name: "Turn to the other booth" }).getAttribute("aria-disabled")).toBe("true");
    act(() => {
      onPrinted(document.createElement("canvas"));
      onPhase("done", 6);
    });
    fireEvent.click(screen.getByRole("button", { name: "Save it" }));
    await waitFor(() => expect(saveStrip).toHaveBeenCalledWith(file));
    fireEvent.click(screen.getByRole("button", { name: "Stick it up" }));
    expect(cabin.stick).toHaveBeenCalledOnce();
  });

  it("keeps working when only the second booth cannot come", async () => {
    startCabin.mockImplementationOnce(() => {
      throw new Error("no room");
    });
    await arrive();
    expect(screen.queryByRole("button", { name: "Turn to the other booth" })).toBeNull();
    expect(screen.getByRole("button", { name: "Take four photos" })).toBeTruthy();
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
