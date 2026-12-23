import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Status } from "./scene";
import Sculpture from "./Sculpture";

interface Parts {
  still: boolean;
  onStatus: (status: Status) => void;
}
const { startScene, controls } = vi.hoisted(() => {
  const controls = { setTool: vi.fn(), strike: vi.fn(), mend: vi.fn(), stop: vi.fn() };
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
    const { unmount } = render(<Sculpture />);
    await settle();
    expect(loadModel).not.toHaveBeenCalled();
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    unmount();
    expect(controls.stop).toHaveBeenCalledOnce();
  });

  it("switches between the hammer and the hand", async () => {
    render(<Sculpture />);
    await arrive();
    const hammer = screen.getByRole("radio", { name: "Hammer" });
    const hand = screen.getByRole("radio", { name: "Hand" });
    expect((hammer as HTMLInputElement).checked).toBe(true);
    await userEvent.click(hand);
    expect((hand as HTMLInputElement).checked).toBe(true);
    expect(controls.setTool).toHaveBeenLastCalledWith("hand");
  });

  it("can be hit without a mouse", async () => {
    render(<Sculpture />);
    await arrive();
    button("Hit it")!.focus();
    await userEvent.keyboard("{Enter}");
    expect(controls.strike).toHaveBeenCalledOnce();
  });

  it("says how many pieces there are, and offers to mend it", async () => {
    render(<Sculpture />);
    await arrive();
    expect(button("Put me back together")).toHaveProperty("disabled", true);
    act(() => startScene.mock.calls[0][0].onStatus({ parts: 12 }));
    expect(screen.getByRole("status").textContent).toBe("In 12 pieces");
    await userEvent.click(button("Put me back together")!);
    expect(controls.mend).toHaveBeenCalledOnce();
    act(() => startScene.mock.calls[0][0].onStatus({ parts: 1 }));
    expect(screen.getByRole("status").textContent).toBe("In one piece");
  });

  it("is left out when it cannot load or be drawn", async () => {
    loadModel.mockRejectedValue(new Error("offline"));
    const { container } = render(<Sculpture />);
    await arrive();
    expect(startScene).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe("");
  });

  it("does not start after the page has been left", async () => {
    const { unmount } = render(<Sculpture />);
    act(() => near());
    unmount();
    await settle();
    expect(startScene).not.toHaveBeenCalled();
  });

  it("passes on that someone prefers less motion", async () => {
    restoreBrowser();
    prepare(true);
    render(<Sculpture />);
    await arrive();
    expect(startScene.mock.calls[0][0].still).toBe(true);
  });
});
