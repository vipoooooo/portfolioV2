import { Object3D, PerspectiveCamera, type WebGLRenderer } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { AWAY } from "../booth/scene";
import type { Sound } from "../booth/sound";
import type { Files } from "./room";
import { startScene, type Touch } from "./scene";

const screen = () => ({ canvas: document.createElement("canvas"), renew: vi.fn() });
vi.mock("./stage", () => ({
  makeStage: () => ({
    upper: screen(), lower: screen(), camera: new PerspectiveCamera(),
    own: { sheet: document.createElement("canvas"), paper: new Object3D(), renew: vi.fn() },
    fit: vi.fn(), draw: vi.fn(), look: vi.fn(), dispose: vi.fn(), warm: async () => {},
    onLower: (u: number, v: number) => ({ x: u * 100, y: v * 50 }),
  }),
}));

const makeTrack = () => Object.assign(new EventTarget(), { stop: vi.fn() });
let track: ReturnType<typeof makeTrack>;
const ask = vi.fn<() => Promise<unknown>>();
let look: (seen: boolean) => void;
const pass = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);

const start = () => {
  let front = true;
  let touches: Touch[] = [];
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, { clientWidth: { value: 970 }, clientHeight: { value: 585 } });
  const told = { onPhase: vi.fn(), onTrouble: vi.fn(), onPrinted: vi.fn(), onSave: vi.fn() };
  const scene = startScene({
    canvas, veil: document.createElement("div"), files: {} as Files, wall: { samples: [document.createElement("canvas")], sheet: { canvas: document.createElement("canvas"), places: [] }, day: "1 May 2026" }, layout: "wide", still: false,
    stand: { renderer: {} as WebGLRenderer, on: () => front, render: vi.fn(), refresh: vi.fn() },
    sound: { unlock: vi.fn(), play: vi.fn(), hush: vi.fn(), stop: vi.fn() } satisfies Sound,
    spare: () => ({ above: 0, below: 0, aside: 0 }), onTouch: (next) => void (touches = next), ...told,
  });
  return {
    scene, ...told,
    keys: () => touches.map(({ id }) => id),
    phase: () => told.onPhase.mock.lastCall?.[0],
    away: () => void (front = false),
  };
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  stubBrowser();
  const callbacks: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      callbacks.push(callback);
    }
    observe() {}
    disconnect() {}
  });
  look = (isIntersecting) => callbacks.forEach((callback) => callback([{ isIntersecting }]));
  track = makeTrack();
  ask.mockReset().mockResolvedValue({ getTracks: () => [track] });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: ask } });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "mediaDevices");
  Reflect.deleteProperty(document, "hidden");
  vi.useRealTimers();
  restoreBrowser();
});

describe("the second booth", () => {
  it("asks for the camera only after a touch, and turns it off after six photos", async () => {
    const { scene, keys, phase, onPrinted } = start();
    look(true);
    await pass(8);
    expect(ask).not.toHaveBeenCalled();
    scene.touch("start");
    await pass(6);
    expect(phase()).toBe("posing");
    expect(track.stop).not.toHaveBeenCalled();
    expect(scene.machine.free()).toBe(false);
    await pass(25);
    expect(phase()).toBe("picking");
    expect(track.stop).toHaveBeenCalled();
    scene.touch("next");
    await pass(0.1);
    expect(phase()).toBe("picking");
    for (const photo of [0, 5, 2, 3]) scene.touch(`photo:${photo}`);
    scene.touch("next");
    expect(phase()).toBe("styling");
    scene.touch("page:frame");
    expect(keys()).toContain("frame:pink");
    scene.touch("frame:pink");
    scene.touch("print");
    await pass(8);
    expect(phase()).toBe("done");
    expect(onPrinted).toHaveBeenCalledOnce();
    scene.machine.stop();
  });

  it.each([
    ["Stop is touched", (scene: ReturnType<typeof startScene>) => scene.touch("stop")],
    ["the card is scrolled away", () => look(false)],
    ["the page is closed", () => void window.dispatchEvent(new Event("pagehide"))],
    ["the page is left", (scene: ReturnType<typeof startScene>) => scene.machine.stop()],
    ["the tab stays hidden", async () => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
      await pass(AWAY / 1000 + 1);
    }],
  ])("turns the camera off when %s", async (_, act) => {
    const { scene } = start();
    look(true);
    scene.touch("start");
    await pass(4);
    expect(track.stop).not.toHaveBeenCalled();
    await act(scene);
    expect(track.stop).toHaveBeenCalled();
    scene.machine.stop();
  });

  it("says why there is no camera, and asks again when told to", async () => {
    ask.mockRejectedValue(new DOMException("no", "NotAllowedError"));
    const { scene, phase, onTrouble } = start();
    look(true);
    scene.touch("start");
    await pass(0.5);
    expect(onTrouble).toHaveBeenCalledWith("refused");
    expect(phase()).toBe("idle");
    scene.begin();
    await pass(0.5);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(phase()).toBe("idle");
    scene.machine.stop();
  });

  it("does nothing while the other booth is in front", async () => {
    const { scene, away } = start();
    away();
    scene.touch("start");
    scene.begin();
    await pass(1);
    expect(ask).not.toHaveBeenCalled();
    scene.machine.stop();
  });
});
