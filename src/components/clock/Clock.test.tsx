import { act, cleanup, render, screen } from "@testing-library/react";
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
  it("says the time in Phnom Penh, and keeps up with it", async () => {
    vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(300);
    render(<Clock />);
    expect(screen.getByRole("heading", { name: "Phnom Penh" })).toBeTruthy();
    const time = screen.getByText("7:41 pm, Thursday");
    expect(time.getAttribute("datetime")).toBe("2026-12-24T19:41+07:00");
    expect(time.parentElement!.textContent).toContain("Where I live, 12 hours ahead of you.");
    // The words are on the wall, so the clock stands before them.
    expect(time.closest("div")!.querySelector("h2")!.textContent).toBe("Phnom Penh");
    expect(time.closest("div")!.querySelector("canvas")).toBeNull();
    await act(async () => void (await vi.advanceTimersByTimeAsync(31_000)));
    expect(time.textContent).toBe("7:42 pm, Thursday");
  });

  it("loads only when someone gets near, and is cleared away with the page", async () => {
    const { unmount } = render(<Clock />);
    expect(loadFiles).not.toHaveBeenCalled();
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    unmount();
    expect(stop).toHaveBeenCalledOnce();
  });

  it("disappears when it cannot be shown", async () => {
    loadFiles.mockRejectedValue(new Error("offline"));
    const { container } = render(<Clock />);
    await arrive();
    expect(container.childElementCount).toBe(0);
  });
});
