import { Mesh, Vector3, type PerspectiveCamera } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { setNight } from "../../theme/night";
import { FIRST, type Design } from "./design";
import type { Files } from "./model";
import { PANELS, pointsTo, type LayoutName } from "./panel";
import { startScene } from "./scene";
import { makeView, type Spare } from "./view";
import type { Works } from "./works";

const SIZES = { wide: [970, 585], tall: [343, 600] };
const SPARE = { above: 120, paper: 16, below: 80, aside: 14 };
/** Everything but the drawing, which needs a graphics card. */
const stage = vi.hoisted(() => ({ camera: null as unknown, works: null as unknown, light: null as unknown, printed: [] as unknown[] }));
vi.mock("./stage", () => ({
  makeStage: (canvas: HTMLCanvasElement, _: Files, layout: LayoutName) => ({
    paper: new Mesh(),
    get camera() {
      return stage.camera;
    },
    fit: (width: number, height: number, spare: Spare) => {
      stage.camera = makeView(layout, width, height, spare);
    },
    warm: async (_night: boolean, show: () => void) => show(),
    onPicture: (point: Vector3) => {
      const at = point.clone().project(stage.camera as PerspectiveCamera);
      return { x: ((at.x + 1) / 2) * canvas.clientWidth, y: ((1 - at.y) / 2) * canvas.clientHeight };
    },
    print: (design: Design) => stage.printed.push(design),
    draw: (works: Works, light: unknown) => {
      stage.works = works;
      stage.light = { ...(light as object) };
    },
    dispose: () => {},
  }),
}));

let canvas: HTMLCanvasElement;
let layout: LayoutName;
let scene: ReturnType<typeof startScene>;
const sound = { unlock: vi.fn(), noise: vi.fn(), play: vi.fn(), stop: vi.fn() };
const heard = { onDesign: vi.fn(), onPoint: vi.fn(), onPlaces: vi.fn(), onTake: vi.fn() };
const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
const design = (): Design => heard.onDesign.mock.lastCall?.[0] ?? FIRST;
const works = () => stage.works as Works;

const start = async (name: LayoutName, still = false) => {
  layout = name;
  const [width, height] = SIZES[name];
  canvas = document.createElement("canvas");
  Object.defineProperties(canvas, {
    clientWidth: { value: width }, clientHeight: { value: height },
    setPointerCapture: { value: () => {} },
    getBoundingClientRect: { value: () => ({ left: 0, top: 0, width, height }) },
  });
  scene = startScene({ canvas, files: {} as Files, layout, design: FIRST, still, sound, spare: () => SPARE, ...heard });
  await wait(0.1);
};
/** Where a point on the machine is on the screen. */
const at = ([x, y]: number[], height = PANELS[layout].top + 0.1): [number, number] => {
  const [width, tall] = SIZES[layout];
  const p = new Vector3(x, height, -y).project(stage.camera as PerspectiveCamera);
  return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * tall];
};
const send = (type: string, [clientX, clientY]: [number, number], pointerType = "mouse") => {
  const event = new MouseEvent(type, { clientX, clientY, button: 0, bubbles: true });
  canvas.dispatchEvent(Object.assign(event, { pointerId: 1, pointerType }));
};
const tap = async (place: [number, number], pointerType?: string) => {
  send("pointerdown", place, pointerType);
  await wait(0.12);
  send("pointerup", place, pointerType);
  await wait(0.1);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout"] });
  stubBrowser();
  vi.stubGlobal("IntersectionObserver", class {
    private tell: (entries: { isIntersecting: boolean }[]) => void;
    constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
      this.tell = tell;
    }
    observe() {
      this.tell([{ isIntersecting: true }]);
    }
    disconnect() {}
  });
  stage.printed = [];
  for (const listen of [...Object.values(sound), ...Object.values(heard)]) listen.mockClear();
});
afterEach(() => {
  scene.stop();
  setNight(false);
  vi.useRealTimers();
  restoreBrowser();
});

describe.each(["wide", "tall"] as const)("the %s machine under a hand", (name) => {
  beforeEach(() => start(name));

  it("sounds when the button is pressed, but not when the finger slides off", async () => {
    await tap(at(PANELS[name].well));
    await wait(1);
    expect(sound.play.mock.calls).toEqual([["pop"]]);
    send("pointerdown", at(PANELS[name].well));
    await wait(0.2);
    expect(works().down).toBeGreaterThan(0.9);
    send("pointerup", [2, 2]);
    await wait(1);
    expect(sound.play).toHaveBeenCalledOnce();
    expect(works().down).toBeCloseTo(0, 1);
  });

  it("turns each knob up and down with a drag", async () => {
    for (const knob of ["round", "bounce", "size", "colour"] as const) {
      const place = at(PANELS[name].knobs[knob], PANELS[name].top + 0.2);
      const before = design()[knob];
      const way = knob === "colour" ? -1 : 1;
      send("pointerdown", place);
      for (let i = 1; i <= 6; i++) send("pointermove", [place[0], place[1] + way * i * 12]);
      send("pointerup", [place[0], place[1] + way * 72]);
      await wait(0.1);
      if (way < 0) expect(design()[knob], knob).toBeGreaterThan(before);
      else expect(design()[knob], knob).toBeLessThan(before);
    }
    expect(sound.noise).toHaveBeenCalledWith("tick");
  });

  it("turns straight to a colour that is tapped", async () => {
    const [x, y] = PANELS[name].knobs.colour;
    // The fourth of eleven, on the left of the knob.
    const turn = pointsTo(3 / 10);
    await tap(at([x + Math.sin(turn) * 0.38, y + Math.cos(turn) * 0.38], PANELS[name].top));
    expect(design().colour).toBe(3);
  });

  it("changes the sound with the keys", async () => {
    await tap(at(PANELS[name].keys[3], PANELS[name].top + 0.05));
    expect(design().sound).toBe("chime");
    await tap(at(PANELS[name].well));
    await wait(0.5);
    expect(sound.play).toHaveBeenLastCalledWith("chime");
  });

  it("only keeps the page from scrolling on a knob", () => {
    const touch = ([clientX, clientY]: [number, number]) => {
      const event = new Event("touchstart", { cancelable: true, bubbles: true });
      canvas.dispatchEvent(Object.assign(event, { touches: [{ clientX, clientY }] }));
      return event.defaultPrevented;
    };
    expect(touch(at(PANELS[name].knobs.size))).toBe(true);
    expect(touch(at(PANELS[name].well))).toBe(false);
    expect(touch([2, 2])).toBe(false);
  });
});

describe("the machine", () => {
  it("explains the knobs until one has been turned", async () => {
    await start("wide");
    const place = at(PANELS.wide.knobs.size, PANELS.wide.top + 0.2);
    send("pointermove", place);
    expect(heard.onPoint.mock.lastCall![0].thing).toEqual({ kind: "knob", knob: "size" });
    send("pointerdown", place);
    send("pointermove", [place[0], place[1] - 40]);
    send("pointerup", [place[0], place[1] - 40]);
    send("pointermove", place);
    expect(heard.onPoint).toHaveBeenLastCalledWith(null);
  });

  it("gets its lamp when the light goes out, and then stops drawing", async () => {
    await start("wide");
    setNight(true);
    await wait(0.28);
    expect(stage.light).toMatchObject({ lamp: 0 });
    await wait(1);
    expect(stage.light).toMatchObject({ dark: 1, lamp: 1 });
    const asked = vi.spyOn(window, "requestAnimationFrame");
    await wait(1);
    expect(asked).not.toHaveBeenCalled();
  });

  it("prints the new settings, and then stops drawing", async () => {
    await start("wide");
    scene.set("size", 40);
    await wait(5);
    expect(stage.printed).toHaveLength(2);
    expect((stage.printed[1] as Design).size).toBe(40);
    const asked = vi.spyOn(window, "requestAnimationFrame");
    await wait(1);
    expect(asked).not.toHaveBeenCalled();
  });

  it("is simply where it ends up for people who asked for less motion", async () => {
    await start("wide", true);
    scene.set("round", 0);
    await wait(0.05);
    expect(works().shape.round).toBe(0);
    expect(works().resting).toBe(true);
    expect(stage.printed).toHaveLength(2);
  });
});
