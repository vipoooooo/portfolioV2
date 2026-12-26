import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import Badge from "./Badge";
import { invite, takeInvite } from "./invite";
import type { Boxes, State } from "./scene";

interface Parts {
  still: boolean;
  onState: (state: State) => void;
  onBoxes: (boxes: Boxes) => void;
  onPicture: (picture: HTMLCanvasElement) => void;
}
const { startScene, controls, stopSound, loadFiles, saveStrip, toFile } = vi.hoisted(() => {
  const controls = {
    begin: vi.fn(), done: vi.fn(), pen: vi.fn(), setName: vi.fn(), setInk: vi.fn(), clear: vi.fn(), camera: vi.fn(),
    shoot: vi.fn(), leaveCamera: vi.fn(), useFile: vi.fn(), typing: vi.fn(), stop: vi.fn(),
  };
  return {
    controls, stopSound: vi.fn(), loadFiles: vi.fn(), saveStrip: vi.fn(), toFile: vi.fn(),
    startScene: vi.fn((parts: Parts) => (void parts, controls)),
  };
});
vi.mock("./scene", () => ({ startScene }));
vi.mock("./files", () => ({ loadFiles }));
vi.mock("./sound", () => ({ makeSound: () => ({ stop: stopSound }) }));
vi.mock("../booth/save", () => ({ saveStrips: saveStrip, toFile }));

let near: (() => void) | null = null;
/** So much of the section is on screen. */
let see: (ratio: number) => void;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 30))));
const parts = () => startScene.mock.lastCall![0];
const now: State = {
  phase: "hang", host: true, name: "", count: 0, trouble: null, ink: "olive", signed: false, photographed: false,
};
const become = (state: Partial<State>) => act(() => parts().onState({ ...now, ...state }));
const arrive = async () => {
  const page = render(<Badge />);
  act(() => near!());
  await settle();
  const box = { x: 10, y: 10, width: 100, height: 40 };
  act(() => parts().onBoxes({ name: box, sign: box, photo: box }));
  return page;
};
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  stubBrowser();
  near = null;
  takeInvite();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => void, options?: { rootMargin?: string }) {
      if (options?.rootMargin) near = () => callback([{ isIntersecting: true, intersectionRatio: 0 }]);
      see = (ratio) => callback([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
    }
    observe() {}
    disconnect() {}
  });
  for (const mock of [startScene, stopSound, ...Object.values(controls)]) mock.mockClear();
  loadFiles.mockReset().mockResolvedValue({});
  saveStrip.mockReset().mockResolvedValue("saved");
  toFile.mockReset().mockResolvedValue(new File(["x"], "visitor-card.png"));
});
afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("Badge", () => {
  it("loads only when someone gets near, and is cleared away", async () => {
    const { unmount } = render(<Badge />);
    await settle();
    expect(loadFiles).not.toHaveBeenCalled();
    act(() => near!());
    await settle();
    expect(controls.camera).not.toHaveBeenCalled();
    unmount();
    expect(controls.stop).toHaveBeenCalledOnce();
    expect(stopSound).toHaveBeenCalledOnce();
  });

  it("has a new card ready for someone sent here from the first screen, once it is in view", async () => {
    invite();
    await arrive();
    expect(controls.begin).not.toHaveBeenCalled();
    act(() => see(0.3));
    expect(controls.begin).not.toHaveBeenCalled();
    act(() => see(0.7));
    expect(controls.begin).toHaveBeenCalledOnce();
    // Not again for whoever only scrolls past later.
    act(() => see(0));
    act(() => see(1));
    expect(controls.begin).toHaveBeenCalledOnce();
    act(() => invite());
    expect(controls.begin).toHaveBeenCalledTimes(2);
  });

  it("keeps its place when it does not come, and tries again", async () => {
    loadFiles.mockRejectedValueOnce(new Error("offline"));
    render(<Badge />);
    act(() => near!());
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    act(() => near!());
    await settle();
    expect(startScene).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("greets a visitor by the name that they type on the card", async () => {
    await arrive();
    expect(screen.getByRole("heading", { name: "Hello, you" })).toBeTruthy();
    fireEvent.click(button("Make your own"));
    expect(controls.begin).toHaveBeenCalledOnce();
    become({ phase: "edit", host: false });
    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), { target: { value: "Dana" } });
    expect(controls.setName).toHaveBeenCalledWith("Dana");
    become({ phase: "edit", host: false, name: "Dana" });
    expect(screen.getByRole("heading", { name: "Hello, Dana" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "blue" }));
    expect(controls.setInk).toHaveBeenCalledWith("blue");
    fireEvent.click(button("Done"));
    expect(controls.done).toHaveBeenCalledOnce();
  });

  it("takes a photo, or a picture that they have", async () => {
    const { container } = await arrive();
    become({ phase: "edit", host: false });
    fireEvent.click(button("Take your photo"));
    expect(controls.camera).toHaveBeenCalledOnce();
    become({ phase: "posing", host: false });
    fireEvent.click(screen.getAllByRole("button", { name: "Take the photo" })[0]);
    expect(controls.shoot).toHaveBeenCalledOnce();
    become({ phase: "edit", host: false, trouble: "none" });
    expect(screen.getAllByText(/can’t find a camera/)).toHaveLength(2);
    expect(button("Choose a picture")).toBeTruthy();
    const file = new File(["x"], "me.jpg", { type: "image/jpeg" });
    fireEvent.change(container.querySelector("input[type=file]")!, { target: { files: [file] } });
    expect(controls.useFile).toHaveBeenCalledWith(file);
  });

  it("can wipe a signature, and leaves with Escape", async () => {
    await arrive();
    become({ phase: "edit", host: false });
    expect(screen.queryByRole("button", { name: "Wipe the signature" })).toBeNull();
    become({ phase: "edit", host: false, signed: true });
    fireEvent.click(button("Wipe the signature"));
    expect(controls.clear).toHaveBeenCalledOnce();
    fireEvent.keyDown(button("Done"), { key: "Escape" });
    expect(controls.done).toHaveBeenCalledOnce();
    become({ phase: "posing", host: false });
    fireEvent.keyDown(button("Choose a picture"), { key: "Escape" });
    expect(controls.leaveCamera).toHaveBeenCalledOnce();
  });

  it("saves the finished card, and says where it is", async () => {
    await arrive();
    become({ phase: "hang", host: false, name: "Dana" });
    act(() => parts().onPicture(document.createElement("canvas")));
    fireEvent.click(button("Save your card"));
    await waitFor(() => expect(screen.getAllByText(/in your downloads/)).toHaveLength(2));
    expect(toFile).toHaveBeenCalledWith(expect.anything(), "visitor-card.png");
    // A new picture has not been saved yet.
    act(() => parts().onPicture(document.createElement("canvas")));
    expect(screen.queryByText(/in your downloads/)).toBeNull();
  });
});
