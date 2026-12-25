import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeToggle } from "./toggle";

const make = (down = false, still = false) => {
  const places: number[] = [];
  const onSnap = vi.fn();
  const toggle = makeToggle({ down, still, show: (at) => places.push(at), onSnap });
  return { toggle, onSnap, places, now: () => places[places.length - 1] };
};
const wait = (ms: number) => vi.advanceTimersByTime(ms);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("the lever", () => {
  it("gives a little when pressed, and falls back when nothing follows", () => {
    const { toggle, onSnap, now } = make();
    toggle.press();
    wait(300);
    expect(now()).toBeGreaterThan(0.1);
    expect(now()).toBeLessThan(0.3);
    toggle.release();
    wait(500);
    expect(now()).toBe(0);
    expect(onSnap).not.toHaveBeenCalled();
  });

  it("snaps over in about 0.12 s, with a tiny overshoot", () => {
    const { toggle, onSnap, places, now } = make();
    toggle.flip();
    wait(20);
    // Not before it has passed the middle.
    expect(onSnap).not.toHaveBeenCalled();
    wait(120);
    expect(onSnap).toHaveBeenCalledExactlyOnceWith(true);
    expect(Math.max(...places)).toBeGreaterThan(1.03);
    expect(Math.max(...places)).toBeLessThan(1.15);
    wait(500);
    expect(now()).toBe(1);
  });

  it("follows a finger, but only goes over past the middle", () => {
    const { toggle, onSnap, now } = make(true);
    toggle.press();
    toggle.drag(-0.45);
    wait(300);
    expect(onSnap).not.toHaveBeenCalled();
    expect(now()).toBeGreaterThan(0.5);
    toggle.drag(-0.6);
    wait(300);
    expect(onSnap).toHaveBeenCalledExactlyOnceWith(false);
    // A finger that trembles in the middle does not make it flutter.
    toggle.drag(-0.49);
    wait(300);
    expect(onSnap).toHaveBeenCalledOnce();
    toggle.release();
    wait(500);
    expect(now()).toBe(0);
  });

  it("follows a light that is changed elsewhere without telling again", () => {
    const { toggle, onSnap, now } = make();
    toggle.follow(true);
    wait(600);
    expect(now()).toBe(1);
    expect(onSnap).not.toHaveBeenCalled();
  });

  it("jumps for those who want less motion", () => {
    const { toggle, onSnap, places } = make(false, true);
    toggle.press();
    toggle.flip();
    expect(onSnap).toHaveBeenCalledExactlyOnceWith(true);
    expect(new Set(places)).toEqual(new Set([0, 1]));
  });
});
