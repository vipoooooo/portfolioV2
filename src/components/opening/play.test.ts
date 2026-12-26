import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isNight, setNight } from "../../theme/night";
import { isClosed } from "./curtain";
import { BLANK, FADE, playOpening } from "./play";

const root = document.documentElement;
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
let stop = () => {};
const play = (onDark?: () => void) => {
  stop = playOpening(onDark);
};

beforeEach(() => {
  vi.useFakeTimers();
  setNight(false);
  localStorage.clear();
  root.dataset.opening = "";
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  delete root.dataset.opening;
  setNight(false);
  localStorage.clear();
});

describe("the opening", () => {
  it("is blank first, then dark, and only then the page comes", async () => {
    play();
    await pass(BLANK - 10);
    expect([isNight(), isClosed()]).toEqual([false, true]);
    await pass(20);
    expect([isNight(), isClosed()]).toEqual([true, true]);
    await pass(FADE);
    expect([isNight(), isClosed()]).toEqual([true, false]);
  });

  it("is over within a second", () => {
    expect(BLANK + FADE).toBeLessThan(1000);
  });

  it("leaves the light on for someone who wants it", async () => {
    localStorage.setItem("light", "on");
    play();
    await pass(BLANK + FADE + 10);
    expect([isNight(), isClosed()]).toEqual([false, false]);
  });

  it.each([
    ["wheel", new Event("wheel")],
    ["touch", new Event("touchmove")],
    ["press", new Event("pointerdown")],
    ["key", new KeyboardEvent("keydown", { key: "Tab" })],
  ])("gets there at once with a %s, while it is still blank", async (_, event) => {
    play();
    await pass(100);
    window.dispatchEvent(event);
    expect([isNight(), isClosed()]).toEqual([true, false]);
  });

  it("goes on for a shortcut of the browser", async () => {
    play();
    await pass(100);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "l", metaKey: true }));
    expect(isClosed()).toBe(true);
  });

  it("tells once that the light went out, and not to someone who keeps it on", async () => {
    const onDark = vi.fn();
    play(onDark);
    await pass(BLANK + 10);
    window.dispatchEvent(new Event("wheel"));
    expect(onDark).toHaveBeenCalledOnce();
    stop();
    setNight(false);
    localStorage.setItem("light", "on");
    play(onDark);
    await pass(BLANK + 10);
    expect(onDark).toHaveBeenCalledOnce();
  });

  it("leaves nothing behind when the page is left half-way", async () => {
    play();
    await pass(100);
    stop();
    expect([isNight(), isClosed()]).toEqual([true, false]);
  });
});
