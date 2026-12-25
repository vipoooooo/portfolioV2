import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import ButtonMachine from "./ButtonMachine";
import { FIRST, KNOBS, SOUNDS, type Design } from "./design";
import type { Places, Pointed } from "./scene";

interface Parts {
  layout: string;
  still: boolean;
  design: Design;
  onDesign: (design: Design) => void;
  onPoint: (pointed: Pointed | null) => void;
  onPlaces: (places: Places) => void;
  onTake: () => void;
}
const { startScene, controls, stopSound } = vi.hoisted(() => {
  const controls = { press: vi.fn(), release: vi.fn(), set: vi.fn(), choose: vi.fn(), take: vi.fn(), stop: vi.fn() };
  return { controls, stopSound: vi.fn(), startScene: vi.fn((parts: Parts) => (void parts, controls)) };
});
const loadFiles = vi.hoisted(() => vi.fn());
vi.mock("./scene", () => ({ startScene }));
vi.mock("./model", () => ({ loadFiles }));
vi.mock("./sound", () => ({ makeSound: () => ({ stop: stopSound }) }));

let near: () => void;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 30))));
const parts = () => startScene.mock.lastCall![0];
const place = { x: 10, y: 10, width: 40, height: 40 };
const places = Object.fromEntries(["button", ...KNOBS, ...SOUNDS].map((name) => [name, place])) as unknown as Places;
const arrive = async () => {
  act(() => near());
  await settle();
  if (startScene.mock.lastCall) act(() => parts().onPlaces(places));
};
const copied = vi.fn();
const allowCopying = (allowed: boolean) => {
  copied.mockReset();
  if (allowed) copied.mockResolvedValue(undefined);
  else copied.mockRejectedValue(new Error("no"));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: copied } });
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
beforeEach(() => {
  prepare();
  startScene.mockClear();
  stopSound.mockClear();
  Object.values(controls).forEach((control) => control.mockClear());
  loadFiles.mockReset().mockResolvedValue({});
  allowCopying(true);
});
afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("ButtonMachine", () => {
  it("loads only when someone gets near, and is cleared away with the page", async () => {
    const { unmount } = render(<ButtonMachine />);
    await settle();
    expect(loadFiles).not.toHaveBeenCalled();
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    expect(parts().still).toBe(false);
    unmount();
    expect(controls.stop).toHaveBeenCalledOnce();
    expect(stopSound).toHaveBeenCalledOnce();
  });

  it("disappears when it cannot be shown", async () => {
    loadFiles.mockRejectedValue(new Error("offline"));
    const { container } = render(<ButtonMachine />);
    await arrive();
    expect(container.childElementCount).toBe(0);
  });

  it("keeps still for people who asked for less motion", async () => {
    prepare(true);
    render(<ButtonMachine />);
    await arrive();
    expect(parts().still).toBe(true);
  });

  it("can be used with the keyboard alone", async () => {
    render(<ButtonMachine />);
    await arrive();
    const button = screen.getByRole("button", { name: "Press me" });
    button.focus();
    fireEvent.keyDown(button, { key: " " });
    fireEvent.keyDown(button, { key: " ", repeat: true });
    expect(controls.press).toHaveBeenCalledOnce();
    expect(controls.release).not.toHaveBeenCalled();
    fireEvent.keyUp(button, { key: " " });
    expect(controls.release).toHaveBeenCalledOnce();
    fireEvent.change(screen.getByRole("slider", { name: "Size" }), { target: { value: "40" } });
    expect(controls.set).toHaveBeenCalledWith("size", 40);
    fireEvent.click(screen.getByRole("radio", { name: "Chime" }));
    expect(controls.choose).toHaveBeenCalledWith("chime");
  });

  it("says what each knob stands at", async () => {
    render(<ButtonMachine />);
    await arrive();
    act(() => parts().onDesign({ ...FIRST, colour: 6, round: 0.4 }));
    expect(screen.getByRole("slider", { name: "Colour" }).getAttribute("aria-valuetext")).toBe("Blue");
    expect(screen.getByRole("slider", { name: "Round" }).getAttribute("aria-valuetext")).toBe("40%");
  });

  it("copies the button as it is now, and takes the paper along", async () => {
    render(<ButtonMachine />);
    await arrive();
    act(() => parts().onDesign({ ...FIRST, size: 44 }));
    fireEvent.click(screen.getByRole("button", { name: "Copy the code" }));
    await screen.findByRole("button", { name: "Copied" });
    expect(copied.mock.lastCall![0]).toContain("height: 44px");
    expect(controls.take).toHaveBeenCalledOnce();
    expect(screen.getByRole("status").textContent).toMatch(/clipboard/);
    act(() => parts().onTake());
    await waitFor(() => expect(copied).toHaveBeenCalledTimes(2));
  });

  it("is honest when copying is not allowed", async () => {
    allowCopying(false);
    render(<ButtonMachine />);
    await arrive();
    fireEvent.click(screen.getByRole("button", { name: "Copy the code" }));
    await screen.findByRole("button", { name: "Try again" });
    expect(controls.take).not.toHaveBeenCalled();
  });

  it("tells what to do with a knob and with the paper", async () => {
    render(<ButtonMachine />);
    await arrive();
    act(() => parts().onPoint({ thing: { kind: "knob", knob: "size" }, below: true, x: 5, y: 5 }));
    expect(screen.getByRole("tooltip").textContent).toBe("Drag up or down");
    act(() => parts().onPoint({ thing: { kind: "paper" }, below: false, x: 5, y: 5 }));
    expect(screen.getByRole("tooltip").textContent).toMatch(/copies the code/);
    act(() => parts().onPoint(null));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
