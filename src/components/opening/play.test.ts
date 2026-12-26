import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isNight, setNight } from "../../theme/night";
import { isClosed } from "./curtain";
import { offerLever } from "../switch/lever";
import { ALONE, FADE, playOpening, PRESS } from "./play";

const root = document.documentElement;
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
let stop = () => {};
let takeAway = () => {};
/** The switch, which turns the light like the real one. */
const press = vi.fn();
const flip = vi.fn(() => setNight(!isNight()));
const play = (onDark?: () => void) => {
  stop = playOpening(onDark);
};

beforeEach(() => {
  vi.useFakeTimers();
  setNight(false);
  localStorage.clear();
  root.dataset.opening = "";
  vi.clearAllMocks();
  takeAway = offerLever({ press, flip });
});
afterEach(() => {
  stop();
  takeAway();
  vi.useRealTimers();
  delete root.dataset.opening;
  setNight(false);
  localStorage.clear();
});

describe("the opening", () => {
  it("presses the switch, turns it over with the light, and only then the page comes", async () => {
    play();
    await pass(ALONE - 10);
    expect(press).not.toHaveBeenCalled();
    await pass(20);
    expect([press.mock.calls.length, isNight(), isClosed()]).toEqual([1, false, true]);
    await pass(PRESS);
    expect([flip.mock.calls.length, isNight(), isClosed()]).toEqual([1, true, true]);
    await pass(FADE);
    expect([isNight(), isClosed()]).toEqual([true, false]);
    expect(flip).toHaveBeenCalledOnce();
  });

  it("is short", () => {
    expect(ALONE + PRESS + FADE).toBeLessThan(1300);
  });

  it("gets dark without a switch, too", async () => {
    takeAway();
    play();
    await pass(ALONE + PRESS + FADE + 10);
    expect([isNight(), isClosed()]).toEqual([true, false]);
  });

  it("leaves the light on for someone who wants it", async () => {
    localStorage.setItem("light", "on");
    play();
    await pass(ALONE + PRESS + FADE + 10);
    expect([isNight(), isClosed()]).toEqual([false, false]);
    expect(press).not.toHaveBeenCalled();
    expect(flip).not.toHaveBeenCalled();
  });

  it.each([
    ["wheel", new Event("wheel")],
    ["touch", new Event("touchmove")],
    ["press", new Event("pointerdown")],
    ["key", new KeyboardEvent("keydown", { key: "Tab" })],
  ])("gets there at once with a %s, while the light is still on", async (_, event) => {
    play();
    await pass(100);
    window.dispatchEvent(event);
    expect([isNight(), isClosed()]).toEqual([true, false]);
  });

  it("goes on when the page only settles, but not when someone scrolls", async () => {
    play();
    await pass(100);
    vi.stubGlobal("scrollY", 4);
    window.dispatchEvent(new Event("scroll"));
    expect(isClosed()).toBe(true);
    vi.stubGlobal("scrollY", 60);
    window.dispatchEvent(new Event("scroll"));
    expect(isClosed()).toBe(false);
    vi.unstubAllGlobals();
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
    await pass(ALONE + PRESS + 10);
    window.dispatchEvent(new Event("wheel"));
    expect(onDark).toHaveBeenCalledOnce();
    stop();
    setNight(false);
    localStorage.setItem("light", "on");
    play(onDark);
    await pass(ALONE + PRESS + 10);
    expect(onDark).toHaveBeenCalledOnce();
  });

  it("leaves nothing behind when the page is left half-way", async () => {
    play();
    await pass(100);
    stop();
    expect([isNight(), isClosed()]).toEqual([true, false]);
  });
});
