import { readFileSync } from "node:fs";
import RAPIER from "@dimforge/rapier3d-compat";
import {
  BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, SpotLight, Texture, type Scene,
} from "three";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { setNight } from "../../theme/night";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Model, ModelMesh } from "./model";
import { Room } from "./room";
import { startScene } from "./scene";
import type { makeSound } from "./sound";

/** Everything but the drawing, which needs a graphics card. */
const card = vi.hoisted(() => ({ scene: null as unknown, drawn: 0 }));
vi.mock("../shared/shadows", () => ({ throwShadows: vi.fn() }));
vi.mock("three", async (original) => ({
  ...(await original<typeof import("three")>()),
  WebGLRenderer: class {
    shadowMap = {};
    setPixelRatio() {}
    setSize() {}
    compileAsync = async () => {};
    initTexture() {}
    properties = { get: () => ({}) };
    render(scene: Scene) {
      card.scene = scene;
      card.drawn++;
    }
    dispose() {}
    forceContextLoss() {}
  },
  PMREMGenerator: class {
    fromScene = () => ({ texture: new Texture(), dispose() {} });
    dispose() {}
  },
}));

const blueprint = JSON.parse(readFileSync("src/assets/play/statue-pieces.json", "utf8"));
const mesh = () => {
  const shape = new BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["_part", 4]] as const)
    shape.setAttribute(name, new Float32BufferAttribute(new Float32Array(3 * size), size));
  return new Mesh(shape, new MeshStandardMaterial()) as ModelMesh;
};
const sound = {
  hear: vi.fn(), seat: vi.fn(), mend: vi.fn(), unlock: vi.fn(), arrive: vi.fn(),
} as unknown as ReturnType<typeof makeSound>;

let now = 0;
let next: ((time: number) => void) | null;
let look: (seen: boolean) => void;
let scene: ReturnType<typeof startScene> | null = null;
const stop = () => {
  scene?.stop();
  scene = null;
};
/** Lets time pass, frame by frame, for as long as the scene wants to draw. */
const run = (seconds: number) => {
  let frames = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    now += 1000 / 60;
    const frame = next;
    next = null;
    if (frame) frames++;
    frame?.(now);
  }
  return frames;
};
const lamp = () => {
  let found!: SpotLight;
  (card.scene as Scene).traverse((thing) => {
    if (thing instanceof SpotLight) found = thing;
  });
  return found;
};

const start = async (still = false) => {
  stop();
  let seed = 7;
  vi.spyOn(Math, "random").mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, { clientWidth: { value: 972 }, clientHeight: { value: 568 } });
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 972, 568);
  const model: Model = { statue: mesh(), hammer: mesh(), blueprint, engine: RAPIER };
  scene = startScene({
    canvas, model, still, sound,
    onStatus: vi.fn(), onKnock: vi.fn(), onTag: vi.fn(), onAim: vi.fn(), onOpen: vi.fn(),
  });
  // Its first picture comes once the graphics card is ready.
  const { drawn } = card;
  await vi.waitFor(() => expect(card.drawn).toBeGreaterThan(drawn + 1));
};

beforeAll(() => RAPIER.init());
beforeEach(() => {
  stubBrowser();
  now = 0;
  next = null;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (frame: (time: number) => void) => ((next = frame), 1));
  vi.stubGlobal("cancelAnimationFrame", () => (next = null));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell: (entries: object[]) => void) {
      look = (seen) => tell([{ isIntersecting: seen, intersectionRatio: seen ? 1 : 0 }]);
    }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => {
  stop();
  setNight(false);
  restoreBrowser();
});

describe("it drops in", () => {
  it("turns its sound on before it lands, and only once", async () => {
    vi.mocked(sound.arrive).mockClear();
    vi.mocked(sound.hear).mockClear();
    await start();
    expect(sound.arrive).not.toHaveBeenCalled();
    look(true);
    expect(sound.arrive).toHaveBeenCalledTimes(1);
    run(3);
    const blows = vi.mocked(sound.hear).mock.calls.flatMap(([all]) => all);
    expect(blows.some(({ kind, strength }) => kind === "plaster" && strength > 0.2)).toBe(true);
    look(false);
    look(true);
    expect(sound.arrive).toHaveBeenCalledTimes(1);
  });
});

describe("night falls", () => {
  /** Where every piece is, a second and a half after a blow. */
  const blow = async (switched: boolean) => {
    const write = vi.spyOn(Room.prototype, "writePoses");
    await start();
    look(true);
    run(4);
    const whole = write.mock.lastCall![0].slice();
    scene!.strike();
    run(0.5);
    if (switched) setNight(true);
    run(1);
    const poses = write.mock.lastCall![0].slice();
    expect(poses).not.toEqual(whole);
    setNight(false);
    return poses;
  };

  it("does not change how it breaks when someone presses the switch in the middle", async () => {
    expect(await blow(true)).toEqual(await blow(false));
  }, 20_000);

  it("wakes the scene for the change, which then sleeps again", async () => {
    await start();
    look(true);
    run(12);
    expect(run(1)).toBe(0);
    setNight(true);
    expect(run(8)).toBeGreaterThan(50);
    expect(run(1)).toBe(0);
    expect(lamp().visible).toBe(true);
    setNight(false);
    expect(run(2)).toBeLessThan(40);
    expect(lamp().visible).toBe(false);
  });

  it("starts in the dark when it is already night", async () => {
    setNight(true);
    await start();
    expect(lamp().visible).toBe(true);
    expect(lamp().intensity).toBeGreaterThan(1);
  });

  it("is over at once where nobody sees it, or without motion", async () => {
    await start();
    setNight(true);
    expect(lamp().visible).toBe(true);
    const lit = lamp().intensity;
    setNight(false);
    await start(true);
    look(true);
    run(8);
    setNight(true);
    run(1 / 60);
    expect(lamp().intensity).toBe(lit);
  });

  it("no longer listens once the page is gone", async () => {
    await start();
    stop();
    const { drawn } = card;
    setNight(true);
    expect(card.drawn).toBe(drawn);
  });
});
