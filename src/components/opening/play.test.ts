import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isNight, setNight } from "../../theme/night";
import { isClosed } from "./curtain";
import { BLANK, FADE, PATIENCE, playOpening } from "./play";
import type { Opening } from "./scene";

const root = document.documentElement;
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const makeScene = () => {
  let isReady = () => {};
  const ready = new Promise<void>((done) => (isReady = done));
  const scene = { ready, begin: vi.fn(), hurry: vi.fn(), turn: vi.fn(), stop: vi.fn() };
  return { scene, isReady };
};
let playing: ReturnType<typeof playOpening> | null = null;
const play = (load: () => Promise<unknown>) => {
  playing = playOpening(load as () => Promise<Opening | null>);
  playing.played.catch(() => {});
  return playing;
};

beforeEach(() => {
  vi.useFakeTimers();
  setNight(false);
  localStorage.clear();
  root.dataset.opening = "";
});
afterEach(() => {
  playing?.stop();
  vi.useRealTimers();
  delete root.dataset.opening;
  setNight(false);
  localStorage.clear();
  document.body.innerHTML = "";
});

describe("the opening", () => {
  it("is blank first, then dark, and only then the scene plays", async () => {
    const { scene, isReady } = makeScene();
    play(async () => scene);
    isReady();
    await pass(BLANK - 10);
    expect(isNight()).toBe(false);
    await pass(20);
    expect(isNight()).toBe(true);
    expect(scene.begin).not.toHaveBeenCalled();
    await pass(FADE);
    expect(scene.begin).toHaveBeenCalledOnce();
    expect(scene.hurry).not.toHaveBeenCalled();
    // The scene itself brings the words.
    expect(isClosed()).toBe(true);
  });

  it("leaves the light on for someone who wants it", async () => {
    localStorage.setItem("light", "on");
    const { scene, isReady } = makeScene();
    play(async () => scene);
    isReady();
    await pass(BLANK + FADE + 10);
    expect(isNight()).toBe(false);
    expect(scene.begin).toHaveBeenCalledOnce();
  });

  it.each([
    ["wheel", new Event("wheel")],
    ["touch", new Event("touchmove")],
    ["press", new Event("pointerdown")],
    ["key", new KeyboardEvent("keydown", { key: "Tab" })],
  ])("gets there at once with a %s, while it is still blank", async (_, event) => {
    const { scene, isReady } = makeScene();
    play(async () => scene);
    isReady();
    await pass(100);
    window.dispatchEvent(event);
    expect(isClosed()).toBe(false);
    expect(isNight()).toBe(true);
    await pass(BLANK + FADE);
    expect(scene.begin).toHaveBeenCalledOnce();
    expect(scene.hurry).toHaveBeenCalled();
  });

  it("goes faster when someone scrolls while it plays, and on for a shortcut of the browser", async () => {
    const { scene, isReady } = makeScene();
    play(async () => scene);
    isReady();
    await pass(BLANK + FADE + 10);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "l", metaKey: true }));
    expect(isClosed()).toBe(true);
    window.dispatchEvent(new Event("scroll"));
    expect(isClosed()).toBe(false);
    expect(scene.hurry).toHaveBeenCalledOnce();
  });

  it("tells once that the light went out, and not to someone who keeps it on", async () => {
    const onDark = vi.fn();
    playing = playOpening(async () => null, onDark);
    await pass(BLANK - 10);
    expect(onDark).not.toHaveBeenCalled();
    await pass(20);
    window.dispatchEvent(new Event("wheel"));
    expect(onDark).toHaveBeenCalledOnce();
    playing.stop();
    setNight(false);
    localStorage.setItem("light", "on");
    playing = playOpening(async () => null, onDark);
    await pass(BLANK + 10);
    expect(onDark).toHaveBeenCalledOnce();
  });

  it("shows the words without the card when that takes too long", async () => {
    play(() => new Promise(() => {}));
    await pass(BLANK + FADE + PATIENCE - 20);
    expect(isClosed()).toBe(true);
    await pass(40);
    expect(isClosed()).toBe(false);
    expect(isNight()).toBe(true);
  });

  it("shows the words where there is no 3D, after the light went out", async () => {
    const { played } = play(async () => {
      throw new Error("no WebGL");
    });
    const failed = vi.fn();
    played.catch(failed);
    await pass(BLANK + FADE + 10);
    expect(failed).toHaveBeenCalled();
    expect(isClosed()).toBe(false);
    expect(isNight()).toBe(true);
  });

  it("leaves nothing behind when the page is left half-way", async () => {
    const { scene, isReady } = makeScene();
    const { stop } = play(async () => scene);
    await pass(100);
    stop();
    expect(isClosed()).toBe(false);
    expect(isNight()).toBe(true);
    isReady();
    await pass(BLANK + FADE + PATIENCE);
    expect(scene.begin).not.toHaveBeenCalled();
  });
});
