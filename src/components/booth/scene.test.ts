import { PerspectiveCamera, Object3D } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AT_HOME } from "./useFull";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { FILMS } from "./films";
import type { Files } from "./model";
import { AWAY, startScene } from "./scene";
import type { Sound } from "./sound";

const stage = vi.hoisted(() => ({
  fit: vi.fn(), warm: vi.fn(async (_: boolean, show: () => void) => show()), draw: vi.fn(), look: vi.fn(), dispose: vi.fn(), showLive: vi.fn(),
  setLight: vi.fn(), printStrip: vi.fn(), setFilm: vi.fn(), say: vi.fn(), onPicture: () => ({ x: 1, y: 1 }), travel: () => 700,
  mouth: () => ({ x: -5, y: -3 }), inHand: () => ({ x: 0, y: 0 }),
}));
vi.mock("./stage", () => ({
  makeStage: () => ({ ...stage, camera: new PerspectiveCamera(), strips: [0, 1, 2].map(() => new Object3D()) }),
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
const start = (still = false, layout: "wide" | "tall" = "wide") => {
  const canvas = document.createElement("canvas");
  canvas.setPointerCapture = () => {};
  Object.defineProperties(canvas, { clientWidth: { value: 970 }, clientHeight: { value: 585 } });
  const told = { onPhase: vi.fn(), onTrouble: vi.fn(), onPlaces: vi.fn(), onFilm: vi.fn(), onPrinted: vi.fn(), onView: vi.fn(), onLineup: vi.fn(), onSave: vi.fn(), onMaker: vi.fn(), onThrown: vi.fn(), onHover: vi.fn(), onHeld: vi.fn() };
  const sound = { unlock: vi.fn(), play: vi.fn(), hush: vi.fn(), stop: vi.fn() } satisfies Sound;
  const scene = startScene({
    canvas, veil: document.createElement("div"), files: {} as Files, layout, still, sound, film: 2,
    room: () => ({ ...AT_HOME, spare: { above: 0, below: 0, aside: 0 } }), ...told,
  });
  return { canvas, scene, sound, ...told };
};
/** Presses for the camera, and once more for the photos. */
const pose = async (scene: ReturnType<typeof startScene>) => {
  scene.begin();
  await flush();
  scene.begin();
  await flush();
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
    scene.stop();
  });

  it("goes off with the fourth photo, before anything is printed", async () => {
    const { scene, sound, onPhase, onPrinted } = start();
    look(true);
    await pose(scene);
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
    scene.stop();
  });

  it.each([
    ["the page is left", (scene: ReturnType<typeof startScene>) => scene.stop()],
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
    scene.stop();
  });

  it("is a mirror first, and takes photos only after a second press", async () => {
    const { scene, sound, onPhase } = start();
    look(true);
    scene.begin();
    await pass(12);
    expect(onPhase).toHaveBeenLastCalledWith("ready", 0);
    expect(sound.play).not.toHaveBeenCalledWith("shoot");
    expect(off()).toBe(false);
    scene.begin();
    await pass(5);
    expect(onPhase).toHaveBeenCalledWith("posing", 1);
    expect(ask).toHaveBeenCalledOnce();
    scene.stop();
  });

  it("goes off when nobody does anything in front of the mirror", async () => {
    const { scene, onPhase } = start();
    look(true);
    scene.begin();
    await pass(80);
    scene.setFilm(4);
    await pass(80);
    expect(off()).toBe(false);
    await pass(15);
    expect(off()).toBe(true);
    expect(onPhase).toHaveBeenLastCalledWith("idle", 0);
    scene.stop();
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
    scene.stop();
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
    scene.stop();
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
    // Whoever looks for themselves in the glass reads there why nobody is in it.
    await pass(1);
    expect(stage.draw.mock.lastCall![0]).toMatchObject({ note: { title: "Your camera is blocked" }, noted: 1 });
    expect(onPrinted).not.toHaveBeenCalled();
    answer = async () => ({ getTracks: () => tracks });
    await pose(scene);
    expect(stage.draw.mock.lastCall![0].note).toBeNull();
    await pass(25);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(onPrinted).toHaveBeenCalledOnce();
    scene.stop();
  });
});

describe("the film", () => {
  const finish = async (scene: ReturnType<typeof startScene>) => {
    look(true);
    await pose(scene);
    await pass(25);
  };

  it("goes around in both directions, and the knob takes the short way", async () => {
    const { scene, onFilm, sound } = start(true);
    look(true);
    scene.setFilm(FILMS.length - 1);
    expect(onFilm).toHaveBeenLastCalledWith(FILMS.length - 1);
    expect(stage.setFilm).toHaveBeenLastCalledWith(FILMS.length - 1);
    await flush();
    // Three notches back, and not seven ahead.
    expect(stage.draw.mock.lastCall![0].panel.knob).toBeCloseTo((-2 * Math.PI * -1) / FILMS.length);
    scene.setFilm(0);
    expect(onFilm).toHaveBeenLastCalledWith(0);
    expect(sound.play).toHaveBeenCalledWith("notch");
    onFilm.mockClear();
    scene.setFilm(0);
    expect(onFilm).not.toHaveBeenCalled();
    scene.stop();
  });

  it("can be changed once the strip is there, and makes one new file when the dial rests", async () => {
    const { scene, onPrinted } = start();
    await finish(scene);
    expect(onPrinted).toHaveBeenCalledOnce();
    stage.printStrip.mockClear();
    for (const film of [3, 4, 5]) scene.setFilm(film);
    await flush();
    expect(onPrinted).toHaveBeenCalledOnce();
    await pass(2);
    expect(stage.printStrip).toHaveBeenCalled();
    expect(onPrinted).toHaveBeenCalledTimes(2);
    expect(ask).toHaveBeenCalledOnce();
    scene.stop();
  });

  it("is the new one on what is saved, also right after a turn", async () => {
    const { scene, onPrinted, onSave } = start();
    await finish(scene);
    scene.setFilm(7);
    scene.save();
    expect(onPrinted).toHaveBeenCalledTimes(2);
    expect(onPrinted.mock.invocationCallOrder[1]).toBeLessThan(onSave.mock.invocationCallOrder[0]);
    scene.stop();
  });

  it("is shown on the last photo for a moment, and then the glass is dark again", async () => {
    const { scene } = start();
    await finish(scene);
    stage.showLive.mockClear();
    scene.setFilm(4);
    await pass(1);
    expect(stage.showLive).toHaveBeenLastCalledWith(expect.objectContaining({ raw: true, mirrored: false }));
    expect(stage.draw.mock.lastCall![0].live).toBeGreaterThan(0.9);
    await pass(8);
    expect(stage.showLive).toHaveBeenLastCalledWith(null);
    stage.draw.mockClear();
    await pass(5);
    expect(stage.draw).not.toHaveBeenCalled();
    scene.stop();
  });

  it("is a mirror first the next time too", async () => {
    const { scene, onPhase } = start();
    await finish(scene);
    scene.begin();
    await pass(2);
    expect(onPhase).toHaveBeenLastCalledWith("ready", 0);
    scene.begin();
    await flush();
    expect(onPhase).toHaveBeenLastCalledWith("posing", 0);
    scene.stop();
  });

  it("saves nothing before there is a strip", async () => {
    const { scene, onSave } = start();
    look(true);
    scene.save();
    await pass(1);
    expect(onSave).not.toHaveBeenCalled();
    scene.stop();
  });
});

describe("the big button", () => {
  it.each(["asking", "posing"])("also stops while it is %s, but not with a double tap", async (phase) => {
    if (phase === "asking") answer = () => new Promise(() => {});
    const { scene, onPhase } = start();
    look(true);
    if (phase === "asking") scene.begin();
    else await pose(scene);
    scene.begin();
    expect(onPhase.mock.lastCall![0]).toBe(phase);
    await pass(1);
    scene.begin();
    expect(onPhase).toHaveBeenLastCalledWith("idle", 0);
    if (phase === "posing") expect(off()).toBe(true);
    scene.stop();
  });
});

describe("several strips", () => {
  const take = async (scene: ReturnType<typeof startScene>, film: number) => {
    scene.begin();
    await flush();
    // While someone sits there, the dial is for the next photos.
    scene.setFilm(film);
    scene.begin();
    await pass(25);
  };

  it("stay in the tray, each on its own film, and are saved all together or without some", async () => {
    const { scene, onSave, onPrinted, onView, onFilm, onLineup } = start();
    look(true);
    await take(scene, 3);
    await take(scene, 6);
    expect(onView).toHaveBeenLastCalledWith(2, null);
    // The key keeps all of them at once. Held up in the dark, some can be left out.
    scene.save();
    expect(onSave).toHaveBeenLastCalledWith([0, 1]);
    expect(onLineup).not.toHaveBeenCalled();
    scene.lift();
    expect(onLineup).toHaveBeenLastCalledWith([{ slot: 0, chosen: true }, { slot: 1, chosen: true }]);
    await pass(1);
    expect(stage.draw.mock.lastCall![0].lineup.dark).toBe(1);
    scene.save();
    expect(onSave).toHaveBeenLastCalledWith([0, 1]);
    expect(onLineup).toHaveBeenLastCalledWith(null);
    await pass(1);
    expect(stage.draw.mock.lastCall![0].lineup.dark).toBe(0);
    scene.lift();
    scene.toggle(0);
    expect(onLineup).toHaveBeenLastCalledWith([{ slot: 0, chosen: false }, { slot: 1, chosen: true }]);
    onSave.mockClear();
    scene.toggle(1);
    scene.save();
    expect(onSave).not.toHaveBeenCalled();
    scene.toggle(1);
    scene.save();
    expect(onSave).toHaveBeenLastCalledWith([1]);
    await pass(1);
    // The dial shows the film of the one in front, and only changes that one.
    scene.lift(0);
    expect(onFilm).toHaveBeenLastCalledWith(3);
    scene.putBack();
    onPrinted.mockClear();
    scene.setFilm(5);
    await pass(3);
    expect(onPrinted.mock.calls.map(([slot]) => slot)).toEqual([0]);
    scene.stop();
  });

  it("can be thrown away one by one, until it is like the first day", async () => {
    const { scene, onThrown, onView, onSave, onFilm, onPhase } = start();
    look(true);
    await take(scene, 3);
    await take(scene, 6);
    scene.toss(1);
    await pass(2);
    expect(onThrown).toHaveBeenCalledExactlyOnceWith(1);
    expect(onView).toHaveBeenLastCalledWith(1, null);
    // The dial is for the one that is in front now.
    expect(onFilm).toHaveBeenLastCalledWith(3);
    scene.save();
    expect(onSave).toHaveBeenLastCalledWith([0]);
    scene.toss(0);
    await pass(2);
    expect(onView).toHaveBeenLastCalledWith(0, null);
    expect(onPhase).toHaveBeenLastCalledWith("idle", 0);
    onSave.mockClear();
    scene.save();
    expect(onSave).not.toHaveBeenCalled();
    await take(scene, 2);
    expect(onView).toHaveBeenLastCalledWith(1, null);
    stage.draw.mockClear();
    await pass(5);
    expect(stage.draw).not.toHaveBeenCalled();
    scene.stop();
  });

  it("are never more than three: the oldest one goes", async () => {
    const { scene, onView, onSave } = start();
    look(true);
    for (const film of [1, 2, 3, 4]) await take(scene, film);
    expect(onView).toHaveBeenLastCalledWith(3, null);
    scene.save();
    expect(onSave).toHaveBeenLastCalledWith([1, 2, 0]);
    scene.stop();
  });

  it("are still there when the next photos are stopped", async () => {
    const { scene, onSave, onView, onLineup } = start();
    look(true);
    await take(scene, 3);
    await pose(scene);
    await pass(3);
    // Nobody looks at strips while the camera counts.
    scene.lift();
    expect(onLineup).not.toHaveBeenCalledWith(expect.any(Array));
    scene.leave();
    expect(onView).toHaveBeenLastCalledWith(1, null);
    scene.save();
    expect(onSave).toHaveBeenCalledOnce();
    scene.stop();
  });

  it("keep their film on phones, where the dial is only for the next photos", async () => {
    const { scene, onFilm, onView, onPrinted } = start(false, "tall");
    look(true);
    await take(scene, 3);
    expect(onView).toHaveBeenLastCalledWith(1, 1);
    scene.lookAway();
    await pass(1.5);
    expect(onView).toHaveBeenLastCalledWith(1, 0);
    onPrinted.mockClear();
    scene.setFilm(7);
    await pass(2);
    expect(onPrinted).not.toHaveBeenCalled();
    onFilm.mockClear();
    scene.lookAway();
    await pass(1.5);
    scene.lookAway();
    await pass(1.5);
    // It stays where it was put, whatever the strips are.
    expect(onFilm).not.toHaveBeenCalled();
    expect(onPrinted).not.toHaveBeenCalled();
    scene.stop();
  });

  it("can be dragged to on phones, but only once there is one", async () => {
    const { canvas, scene, onView } = start(false, "tall");
    look(true);
    const swipe = async (dy: number) => {
      const event = (kind: string, clientY: number) =>
        Object.defineProperties(new MouseEvent(kind, { bubbles: true, button: 0, clientX: 5, clientY }), {
          pointerId: { value: 1 }, pointerType: { value: "touch" }, timeStamp: { value: performance.now() },
        });
      canvas.dispatchEvent(event("pointerdown", 400));
      for (const part of [0.5, 1]) window.dispatchEvent(event("pointermove", 400 + dy * part));
      // It rests before it lets go, so only the way counts.
      await pass(0.2);
      window.dispatchEvent(event("pointerup", 400 + dy));
      await pass(1.5);
    };
    await swipe(-500);
    expect(onView.mock.lastCall?.[1] ?? 0).toBe(0);
    await take(scene, 3);
    await swipe(500);
    expect(onView).toHaveBeenLastCalledWith(1, 0);
    expect(stage.draw.mock.lastCall![0].focus).toBe(0);
    await swipe(-500);
    expect(onView).toHaveBeenLastCalledWith(1, 1);
    // A short pull is enough, but not a twitch.
    await swipe(40);
    expect(onView).toHaveBeenLastCalledWith(1, 1);
    await swipe(120);
    expect(onView).toHaveBeenLastCalledWith(1, 0);
    scene.stop();
  });
});

it("draws nothing while nothing moves", async () => {
  const { scene } = start();
  look(true);
  await pass(1);
  stage.draw.mockClear();
  await pass(10);
  expect(stage.draw).not.toHaveBeenCalled();
  scene.stop();
});
