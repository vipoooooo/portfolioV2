import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { setNight } from "../../theme/night";
import type { Files } from "./model";
import { startScene } from "./scene";
import type { Show } from "./stage";

/** Everything but the drawing, which needs a graphics card. */
const stage = vi.hoisted(() => ({ shown: [] as unknown[] }));
vi.mock("./stage", () => ({
  makeStage: () => ({
    fit: () => {},
    warm: async (_night: boolean, show: () => void) => show(),
    draw: (show: unknown) => stage.shown.push(show),
    dispose: () => {},
  }),
}));

let canvas: HTMLCanvasElement;
let scene: ReturnType<typeof startScene>;
let sight: (seen: boolean) => void;
const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
const last = () => stage.shown.at(-1) as Show;
const start = async (still = false) => {
  canvas = document.createElement("canvas");
  Object.assign(canvas, { setPointerCapture: () => {} });
  scene = startScene({ canvas, files: {} as Files, still, spare: () => ({ above: 0, below: 0, aside: 0 }) });
  sight(true);
  await wait(0.1);
};
const send = (type: string, clientX: number) =>
  canvas.dispatchEvent(Object.assign(new MouseEvent(type, { clientX, button: 0 }), { pointerId: 1, pointerType: "touch" }));

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-24T08:30:15Z") });
  stubBrowser();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
      sight = (isIntersecting) => tell([{ isIntersecting }]);
    }
    observe() {}
    disconnect() {}
  });
  stage.shown = [];
});
afterEach(() => {
  scene.stop();
  setNight(false);
  vi.useRealTimers();
  restoreBrowser();
});

describe("the clock on the page", () => {
  it("shows half past three when it is that late in Phnom Penh", async () => {
    await start();
    await wait(2);
    expect(last().hands.hour * 12).toBeCloseTo(3.5, 1);
    expect(last().hands.minute * 60).toBeCloseTo(30.3, 1);
  });

  it("draws less often once only the hands move, and not at all out of sight", async () => {
    await start();
    await wait(3);
    stage.shown = [];
    await wait(1);
    expect(stage.shown.length).toBeGreaterThan(20);
    expect(stage.shown.length).toBeLessThan(35);
    sight(false);
    stage.shown = [];
    await wait(1);
    expect(stage.shown).toHaveLength(0);
  });

  it("turns with a finger, and back when it is let go", async () => {
    await start();
    await wait(2);
    send("pointerdown", 100);
    send("pointermove", 180);
    await wait(0.1);
    expect(last().turn).toBeGreaterThan(0.3);
    send("pointerup", 180);
    await wait(2);
    expect(last().turn).toBe(0);
  });

  it("gets its lamp when the light goes out", async () => {
    await start();
    expect(last()).toMatchObject({ dark: 0, lamp: 0 });
    setNight(true);
    await wait(0.25);
    expect(last().dark).toBeGreaterThan(0.8);
    expect(last().lamp).toBe(0);
    await wait(1);
    expect(last()).toMatchObject({ dark: 1, lamp: 1 });
  });

  it("starts in the dark when it is night already, and ticks without motion", async () => {
    setNight(true);
    await start(true);
    await wait(0.6);
    expect(last()).toMatchObject({ dark: 1, lamp: 1, turn: 0 });
    expect(last().hands.second * 60).toBeCloseTo(Math.round(last().hands.second * 60));
  });
});
