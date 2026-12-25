import { Plane, Raycaster, Vector2, Vector3, type Intersection } from "three";
import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import {
  KNOBS, MARKS, partOf, SOUNDS, valueAt,
  type Design, type KnobName, type SoundName,
} from "./design";
import type { Files } from "./model";
import { capOf, PANELS, pointsTo, type LayoutName } from "./panel";
import type { Sound } from "./sound";
import { makeStage } from "./stage";
import type { Spare } from "./view";
import { Works, type News } from "./works";

/** Everything on the machine that someone can touch. */
export type Thing =
  | { kind: "button" | "paper" }
  | { kind: "key"; sound: SoundName }
  | { kind: "knob"; knob: KnobName };

export interface Pointed {
  thing: Thing;
  /** Its tip goes below it, where it covers nothing else that matters. */
  below: boolean;
  x: number;
  y: number;
}
/** Where a part is in the picture, in pixels: its middle and its size. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type Places = Record<"button" | KnobName | SoundName, Place>;

interface Parts {
  canvas: HTMLCanvasElement;
  files: Files;
  layout: LayoutName;
  design: Design;
  /** Without motion, things are simply where they end up. */
  still: boolean;
  sound: Sound;
  spare: (width: number) => Spare;
  onDesign: (design: Design) => void;
  onPoint: (pointed: Pointed | null) => void;
  onPlaces: (places: Places) => void;
  /** Someone took the paper. */
  onTake: () => void;
}

/** So far a finger moves for all of a knob, in pixels. */
const ALL_THE_WAY = 190;
/** A press that moves less than this, in pixels, is a tap. */
const NUDGE = 5;
/** Longest step that is worked out at once, in seconds. */
const STEP = 0.05;
const UP = new Vector3(0, 1, 0);

export const startScene = ({
  canvas, files, layout, design, still, sound, spare, onDesign, onPoint, onPlaces, onTake,
}: Parts) => {
  const panel = PANELS[layout];
  const works = new Works(design);
  const stage = makeStage(canvas, files, layout);
  stage.print(design);
  const evening = new Evening(isNight(), still);
  let told = design;
  let warm = false;
  let seen = false;

  const draw = () => {
    if (warm) stage.draw(works, evening);
  };

  const tell = (news: News[]) => {
    for (const one of news) {
      if (one === "press") sound.noise("down");
      else if (one === "release") sound.play(works.design.sound);
      else if (one === "paper") stage.print(works.design);
      else if (!still || one === "tick" || one === "key") sound.noise(one);
    }
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    const seconds = Math.min((time - last) / 1000, STEP);
    last = time;
    tell(works.step(Math.max(seconds, 0)));
    evening.step(Math.max(seconds, 0));
    // Straight to where everything ends up.
    if (still) for (let i = 0; i < 240 && !works.resting && !holding; i++) tell(works.step(1 / 60));
    if (works.design !== told) onDesign((told = works.design));
    if (seen) draw();
    frame = works.resting && evening.resting ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || signal.aborted) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Tells the page where the parts are, for the keyboard. */
  const place = () => {
    const at = ([x, y]: number[], [wide, deep]: number[], height: number): Place => {
      const corners = [-1, 1].flatMap((a) => [-1, 1].map((b) =>
        stage.onPicture(new Vector3(x + (a * wide) / 2, height, -(y + (b * deep) / 2)))
      ));
      const xs = corners.map((corner) => corner.x);
      const ys = corners.map((corner) => corner.y);
      const [left, top] = [Math.min(...xs), Math.min(...ys)];
      const [width, tall] = [Math.max(...xs) - left, Math.max(...ys) - top];
      return { x: left + width / 2, y: top + tall / 2, width, height: tall };
    };
    const cap = capOf(works.design);
    const places = { button: at(panel.well, [cap.width, cap.depth], panel.top + 0.2) } as Places;
    for (const knob of KNOBS) places[knob] = at(panel.knobs[knob], [0.6, 0.6], panel.top + 0.12);
    SOUNDS.forEach((name, i) => (places[name] = at(panel.keys[i], panel.key, panel.top + 0.06)));
    onPlaces(places);
  };

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    stage.fit(width, height, spare(width));
    place();
    draw();
    wake();
  };

  // --- What hands do.
  const rays = new Raycaster();
  const point = (event: { clientX: number; clientY: number }) => {
    const box = canvas.getBoundingClientRect();
    rays.setFromCamera(
      new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2),
      stage.camera
    );
    return rays;
  };
  /** Where a ray meets this height, on the machine's own measures. */
  const onHeight = ({ ray }: Raycaster, height: number) => {
    const at = ray.intersectPlane(new Plane(UP, -height), new Vector3());
    return at && { x: at.x, y: -at.z };
  };
  const find = (event: { clientX: number; clientY: number }): Thing | null => {
    const looked = point(event);
    const { top, key, knobs, knob: [round, high], well } = panel;
    // Knobs stand up, so both their tops and their feet count.
    const tops = onHeight(looked, top + high);
    const feet = onHeight(looked, top);
    if (!tops || !feet) return null;
    let near: { knob: KnobName; far: number } | null = null;
    for (const knob of KNOBS) {
      const [x, y] = knobs[knob];
      const far = Math.min(Math.hypot(tops.x - x, tops.y - y), Math.hypot(feet.x - x, feet.y - y));
      if (far < round + 0.14 && (!near || far < near.far)) near = { knob, far };
    }
    if (near) return { kind: "knob", knob: near.knob };
    for (const [i, name] of SOUNDS.entries()) {
      const [x, y] = panel.keys[i];
      if (Math.abs(feet.x - x) < key[0] / 2 + 0.07 && Math.abs(feet.y - y) < key[1] / 2 + 0.1)
        return { kind: "key", sound: name };
    }
    const lid = onHeight(looked, top + 0.24);
    const cap = capOf(works.design);
    // The front of the button can be pressed as well.
    if (lid && Math.abs(lid.x - well[0]) < cap.width / 2 && lid.y - well[1] < cap.depth / 2 && feet.y - well[1] > -cap.depth / 2 - 0.1 &&
      Math.abs(feet.x - well[0]) < cap.width / 2 + 0.1 && lid.y > well[1] - cap.depth / 2 - 0.3)
      return { kind: "button" };
    const met: Intersection[] = works.out > 0.5 && works.gone === 0 ? looked.intersectObject(stage.paper) : [];
    return met.length ? { kind: "paper" } : null;
  };
  /** The mark that was tapped, next to a knob, or null on the knob itself. */
  const markAt = (event: PointerEvent, knob: KnobName) => {
    const at = onHeight(point(event), panel.top);
    if (!at) return null;
    const [x, y] = [at.x - panel.knobs[knob][0], at.y - panel.knobs[knob][1]];
    if (Math.hypot(x, y) < panel.knob[0] + 0.02) return null;
    const turn = Math.atan2(x, y);
    const ways = Array.from({ length: MARKS }, (_, i) => i / (MARKS - 1));
    return ways.reduce((best, way) => (Math.abs(pointsTo(way) - turn) < Math.abs(pointsTo(best) - turn) ? way : best));
  };

  interface Holding {
    thing: Thing;
    x: number;
    y: number;
    /** How far the knob was turned when it was taken. */
    part: number;
    dragged: boolean;
  }
  let holding: Holding | null = null;
  let learned = false;

  const same = (a: Thing, b: Thing | null) => JSON.stringify(a) === JSON.stringify(b);
  const show = (thing: Thing | null) => {
    canvas.dataset.over = thing?.kind ?? "";
    // The button and the keys say themselves what they are, and so do the
    // knobs once one has been turned.
    if (!thing || thing.kind === "button" || thing.kind === "key" || (thing.kind === "knob" && learned)) {
      onPoint(null);
      return;
    }
    const at = thing.kind === "knob"
      ? new Vector3(panel.knobs[thing.knob][0], panel.top, -panel.knobs[thing.knob][1] + 0.4)
      : new Vector3(panel.slot[0], panel.top + 1.05, -panel.slot[1] - 0.35);
    const { x, y } = stage.onPicture(at);
    onPoint({ thing, below: thing.kind === "knob", x: Math.round(x), y: Math.round(y) });
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || holding) return;
    sound.unlock();
    const thing = find(event);
    if (!thing) {
      show(null);
      return;
    }
    holding = {
      thing, x: event.clientX, y: event.clientY, dragged: false,
      part: thing.kind === "knob" ? partOf(works.design, thing.knob) : 0,
    };
    if (thing.kind === "button") works.press();
    if (thing.kind === "key") works.held = thing.sound;
    if (thing.kind === "knob") {
      works.holding = true;
      works.setting = thing.knob;
    }
    if (event.pointerType !== "mouse") show(thing);
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.held = "";
    wake();
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (!holding) {
      if (event.pointerType === "mouse") show(find(event));
      return;
    }
    const [dx, dy] = [event.clientX - holding.x, event.clientY - holding.y];
    if (!holding.dragged && Math.hypot(dx, dy) < NUDGE) return;
    holding.dragged = true;
    if (holding.thing.kind !== "knob") return;
    learned = true;
    onPoint(null);
    // Up and to the right is more, as on every mixing desk.
    const part = holding.part + (dx - dy) / ALL_THE_WAY;
    works.set(holding.thing.knob, valueAt(holding.thing.knob, part));
    wake();
  }, { signal });

  const letGo = (event: PointerEvent, meant: boolean) => {
    // Phones only allow sound once a finger lifts, not when it lands.
    if (meant) sound.unlock();
    if (!holding) return;
    const { thing, dragged } = holding;
    holding = null;
    works.holding = false;
    works.held = null;
    delete canvas.dataset.held;
    const on = meant && same(thing, find(event));
    if (thing.kind === "button") works.release(on);
    else if (thing.kind === "key" && on) works.choose(thing.sound);
    else if (thing.kind === "paper" && on && !dragged) onTake();
    else if (thing.kind === "knob" && on && !dragged) {
      const mark = markAt(event, thing.knob);
      if (mark !== null) works.set(thing.knob, valueAt(thing.knob, mark));
    }
    if (event.pointerType === "mouse") show(find(event));
    wake();
  };
  canvas.addEventListener("pointerup", (event) => letGo(event, true), { signal });
  canvas.addEventListener("pointercancel", (event) => letGo(event, false), { signal });
  canvas.addEventListener("lostpointercapture", (event) => letGo(event, false), { signal });
  canvas.addEventListener("pointerleave", (event) => {
    if (!holding && event.pointerType === "mouse") show(null);
  }, { signal });
  // A finger on a knob turns it, and does not scroll the page.
  canvas.addEventListener("touchstart", (event) => {
    if (event.touches.length === 1 && find(event.touches[0])?.kind === "knob") event.preventDefault();
  }, { signal, passive: false });
  canvas.addEventListener("contextmenu", (event) => {
    if (holding) event.preventDefault();
  }, { signal });

  fit();
  const appear = () => {
    if (signal.aborted) return;
    warm = true;
    draw();
  };
  stage.warm(isNight(), appear).catch(appear);
  const deaf = onNight(() => {
    evening.turn(isNight());
    wake();
  });
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([{ isIntersecting }]) => {
    seen = isIntersecting;
    if (seen) {
      draw();
      wake();
    }
  });
  sight.observe(canvas);

  return {
    press: () => {
      sound.unlock();
      works.press();
      wake();
    },
    /** `meant` is false when it does not count as a press. */
    release: (meant = true) => {
      if (meant) sound.unlock();
      works.release(meant);
      wake();
    },
    set: (knob: KnobName, value: number) => {
      sound.unlock();
      works.set(knob, value);
      wake();
    },
    choose: (name: SoundName) => {
      sound.unlock();
      works.choose(name);
      wake();
    },
    /** Tears the paper off, and prints a new one. */
    take: () => {
      sound.unlock();
      works.take();
      wake();
    },
    stop: () => {
      listeners.abort();
      deaf();
      sizes.disconnect();
      sight.disconnect();
      cancelAnimationFrame(frame);
      stage.dispose();
    },
  };
};
