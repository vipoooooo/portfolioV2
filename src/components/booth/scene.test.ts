import { PerspectiveCamera, Object3D, type WebGLRenderer } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Files } from "./model";
import { AWAY, startScene } from "./scene";
import type { Sound } from "./sound";

const stage = vi.hoisted(() => ({
  fit: vi.fn(), warm: vi.fn(async (_: boolean, show: () => void) => show()), draw: vi.fn(), look: vi.fn(), dispose: vi.fn(), showLive: vi.fn(),
  setLevels: vi.fn(), printStrip: vi.fn(), onPicture: () => ({ x: 1, y: 1 }),
}));
vi.mock("./stage", () => ({
  makeStage: () => ({ ...stage, camera: new PerspectiveCamera(), strip: new Object3D(), sheet: document.createElement("canvas") }),
}));

const makeTrack = () => Object.assign(new EventTarget(), { stop: vi.fn() });
let tracks: ReturnType<typeof makeTrack>[];
let answer: () => Promise<unknown>;
const ask = vi.fn(() => answer());
/** Tells every observer whether the card can be seen. */
let look: (seen: boolean) => void;

const flush = () => vi.advanceTimersByTimeAsync(20);
const pass = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
const off = () => tracks.every((track) => track.stop.mock.calls.length > 0);
const start = (still = false) => {
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, { clientWidth: { value: 970 }, clientHeight: { value: 585 } });
  const told = { onPhase: vi.fn(), onTrouble: vi.fn(), onPlace: vi.fn(), onPrinted: vi.fn(), onSave: vi.fn() };
  const sound = { unlock: vi.fn(), play: vi.fn(), hush: vi.fn(), stop: vi.fn() } satisfies Sound;
  const scene = startScene({
    canvas, stand: { renderer: {} as WebGLRenderer, on: () => true, render: vi.fn(), refresh: vi.fn() }, veil: document.createElement("div"), files: {} as Files, layout: "wide", still, sound,
    spare: () => ({ above: 0, below: 0, aside: 0 }), ...told,
  });
  return { scene, sound, ...told };
};
const hide = (hidden: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  // Browsers draw no pictures for a tab that nobody sees.
  if (hidden) vi.stubGlobal("requestAnimationFrame", () => 1);
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  stubBrowser();
  const callbacks: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      callbacks.push(callback);
    }
    observe() {}
    disconnect() {}
  });
  look = (seen) => callbacks.forEach((callback) => callback([{ isIntersecting: seen }]));
  tracks = [makeTrack()];
  answer = async () => ({ getTracks: () => tracks });
  ask.mockClear();
  stage.draw.mockClear();
  stage.showLive.mockClear();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: ask } });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "mediaDevices");
  Reflect.deleteProperty(document, "hidden");
  vi.useRealTimers();
  restoreBrowser();
});

describe("the camera", () => {
  it("is only asked for after a press", async () => {
    const { scene } = start();
    look(true);
    await pass(5);
    expect(ask).not.toHaveBeenCalled();
    scene.press();
    await flush();
    scene.release(false);
    expect(ask).not.toHaveBeenCalled();
    scene.press();
    scene.release();
    expect(ask).toHaveBeenCalledOnce();
    scene.machine.stop();
  });

  it("goes off with the fourth photo, before anything is printed", async () => {
    const { scene, sound, onPhase, onPrinted } = start();
    look(true);
    scene.begin();
    await flush();
    let tenths = 0;
    while (!onPhase.mock.calls.some(([phase]) => phase === "printing") && tenths++ < 300) {
      expect(off()).toBe(false);
      await pass(0.1);
    }
    expect(off()).toBe(true);
    expect(sound.play).not.toHaveBeenCalledWith("print");
    await pass(8);
    expect(onPrinted).toHaveBeenCalledOnce();
    expect(onPhase).toHaveBeenLastCalledWith("done", 4);
    scene.machine.stop();
  });

  it.each([
    ["the page is left", (scene: ReturnType<typeof startScene>) => scene.machine.stop()],
    ["someone presses stop", (scene: ReturnType<typeof startScene>) => scene.leave()],
    ["the section is scrolled far away", () => look(false)],
    ["the browser puts the page away", () => window.dispatchEvent(new Event("pagehide"))],
  ])("goes off when %s", async (_, leave) => {
    const { scene } = start();
    look(true);
    scene.begin();
    await pass(3);
    expect(off()).toBe(false);
    leave(scene);
    expect(off()).toBe(true);
    expect(stage.showLive).toHaveBeenLastCalledWith(null);
    scene.machine.stop();
  });

  it("goes off when the tab is out of sight for long, but not at a glance", async () => {
    const { scene, onPhase } = start();
    look(true);
    scene.begin();
    await pass(1);
    hide(true);
    await pass(2);
    hide(false);
    await pass(1);
    expect(off()).toBe(false);
    hide(true);
    await pass(AWAY / 1000 + 1);
    expect(off()).toBe(true);
    expect(onPhase).toHaveBeenLastCalledWith("idle", 0);
    scene.machine.stop();
  });

  it("goes off at once when it comes after someone left", async () => {
    let allow = () => {};
    answer = () => new Promise((done) => (allow = () => done({ getTracks: () => tracks })));
    const { scene, onPhase } = start();
    look(true);
    scene.begin();
    await flush();
    look(false);
    allow();
    await flush();
    expect(off()).toBe(true);
    expect(onPhase).toHaveBeenLastCalledWith("idle", 0);
    scene.machine.stop();
  });

  it("can be asked for again after a no", async () => {
    answer = async () => {
      throw Object.assign(new Error(), { name: "NotAllowedError" });
    };
    const { scene, onTrouble, onPrinted } = start();
    look(true);
    scene.begin();
    await flush();
    expect(onTrouble).toHaveBeenCalledWith("refused");
    expect(onPrinted).not.toHaveBeenCalled();
    answer = async () => ({ getTracks: () => tracks });
    scene.begin();
    await pass(25);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(onPrinted).toHaveBeenCalledOnce();
    scene.machine.stop();
  });
});

it("draws nothing while nothing moves", async () => {
  const { scene } = start();
  look(true);
  await pass(1);
  stage.draw.mockClear();
  await pass(10);
  expect(stage.draw).not.toHaveBeenCalled();
  scene.machine.stop();
});
