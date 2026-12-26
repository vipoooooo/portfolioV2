import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdOthers, whenNear } from "./whenNear";

let near: (isIntersecting: boolean) => void;
const scroll = () => window.dispatchEvent(new Event("scroll"));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      near = (isIntersecting) => callback([{ isIntersecting }]);
    }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("whenNear", () => {
  it("starts at once for someone who is already there", () => {
    const start = vi.fn();
    whenNear(document.body, start);
    near(false);
    expect(start).not.toHaveBeenCalled();
    near(true);
    expect(start).toHaveBeenCalledOnce();
  });

  it("waits until the scrolling rests", () => {
    const start = vi.fn();
    whenNear(document.body, start);
    scroll();
    near(true);
    vi.advanceTimersByTime(100);
    scroll();
    vi.advanceTimersByTime(100);
    expect(start).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(start).toHaveBeenCalledOnce();
  });

  it("does not start for someone who only passes by, or has left", () => {
    const start = vi.fn();
    const stop = whenNear(document.body, start);
    scroll();
    near(true);
    vi.advanceTimersByTime(50);
    near(false);
    vi.advanceTimersByTime(1000);
    scroll();
    near(true);
    stop();
    vi.advanceTimersByTime(1000);
    expect(start).not.toHaveBeenCalled();
  });

  it("lets one thing go first, and starts the others after it", async () => {
    const [first, other, left] = [vi.fn(), vi.fn(), vi.fn()];
    let done = () => {};
    holdOthers(new Promise<void>((over) => (done = over)));
    whenNear(document.body, first, true);
    near(true);
    expect(first).toHaveBeenCalledOnce();
    whenNear(document.body, other);
    near(true);
    const stop = whenNear(document.body, left);
    near(true);
    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(other).not.toHaveBeenCalled();
    done();
    await vi.advanceTimersByTimeAsync(1);
    expect(other).toHaveBeenCalledOnce();
    expect(left).not.toHaveBeenCalled();
  });
});
