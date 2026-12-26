import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import Clock from "./Clock";

const { stop, startScene, loadFiles } = vi.hoisted(() => {
  const stop = vi.fn();
  return { stop, startScene: vi.fn((parts: { still: boolean }) => (void parts, { stop })), loadFiles: vi.fn() };
});
vi.mock("./scene", () => ({ startScene }));
vi.mock("./model", () => ({ loadFiles }));

let near: () => void;
const arrive = async () => {
  act(() => near());
  await act(async () => void (await vi.advanceTimersByTimeAsync(20)));
};

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-24T12:41:30Z") });
  stubBrowser();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
      near = () => tell([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  });
  startScene.mockClear();
  stop.mockClear();
  loadFiles.mockReset().mockResolvedValue({});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  restoreBrowser();
});

describe("Clock", () => {
  it("loads only when someone gets near, and is cleared away with the page", async () => {
    const { unmount } = render(<Clock />);
    expect(loadFiles).not.toHaveBeenCalled();
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    unmount();
    expect(stop).toHaveBeenCalledOnce();
  });

  it("stays away without a word when it does not come", async () => {
    loadFiles.mockRejectedValueOnce(new Error("offline"));
    const { container } = render(<Clock />);
    await arrive();
    expect(startScene).not.toHaveBeenCalled();
    expect(container.textContent).toBe("");
    expect(container.querySelector("[data-here]")).toBeNull();
  });
});
