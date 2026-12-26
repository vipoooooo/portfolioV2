import { Plane, Raycaster, Vector2, Vector3, type Camera, type Object3D } from "three";
import { FILMS } from "./films";
import { followMouse } from "./lean";
import { FACE, PANELS, spotsOf, type PartName } from "./places";
import type { LayoutName } from "./parts";

interface Parts {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  /** Without motion, the eye does not follow the mouse. */
  still: boolean;
  camera: Camera;
  layout: LayoutName;
  alone: boolean;
  /** Sound may only start from a touch. */
  unlock: () => void;
  press: (part: PartName) => void;
  /** `meant` when the finger was still on it. */
  release: (part: PartName, meant: boolean) => void;
  /** Turns the dial by so many films. */
  turn: (by: number) => void;
  /** Whether a part does something now. */
  works: (part: PartName) => boolean;
  /** The strip, as long as it can be taken. */
  strip: () => Object3D | null;
  onSave: () => void;
  wake: () => void;
}

const SLICE = (2 * Math.PI) / FILMS.length;
/** A finger that moved less than this, in pixels, only tapped the dial. */
const TAP = 7;
/** So close to the middle of the dial a finger has no direction. */
const CLOSE = 0.1;

/** Mouse and fingers on the picture: every part of the machine, the strip, and the eye. */
export const watchHands = ({
  canvas, signal, still, camera, layout, alone, unlock, press, release, turn, works, strip, onSave, wake,
}: Parts) => {
  const rays = new Raycaster();
  const spots = spotsOf(layout, alone);
  const plane = new Plane(new Vector3(0, 0, 1), -FACE);
  /** Where on the machine it is. */
  const meet = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const [u, v] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    rays.setFromCamera(new Vector2(u * 2 - 1, 1 - v * 2), camera);
    return rays.ray.intersectPlane(plane, new Vector3());
  };
  const find = (event: PointerEvent): PartName | "strip" | null => {
    const met = meet(event);
    const spot = met && spots.find(({ area: [x, y, wide, high] }) =>
      Math.abs(met.x - x) < wide / 2 && Math.abs(met.y - y) < high / 2);
    if (spot) return spot.name;
    const paper = strip();
    return paper && rays.intersectObject(paper).length ? "strip" : null;
  };

  let holding: PartName | "strip" | null = null;
  /** The finger that holds it. Others do not count. */
  let finger = -1;
  /** The dial under the finger: its middle, where the finger was, and how far it went. */
  let dial = { x: 0, y: 0, last: null as number | null, far: 0, steps: 0, from: [0, 0], moved: false };
  const angleOn = (event: PointerEvent) => {
    const met = meet(event);
    if (!met || Math.hypot(met.x - dial.x, met.y - dial.y) < CLOSE) return null;
    return Math.atan2(met.y - dial.y, met.x - dial.x);
  };
  const takeDial = (event: PointerEvent) => {
    const met = meet(event);
    const { x, y } = PANELS[layout].dials.reduce((best, one) =>
      met && Math.hypot(one.x - met.x, one.y - met.y) < Math.hypot(best.x - met.x, best.y - met.y) ? one : best);
    dial = { x, y, last: null, far: 0, steps: 0, from: [event.clientX, event.clientY], moved: false };
    dial.last = angleOn(event);
  };
  const followDial = (event: PointerEvent) => {
    dial.moved ||= Math.hypot(event.clientX - dial.from[0], event.clientY - dial.from[1]) > TAP;
    const now = angleOn(event);
    if (now === null) return;
    if (dial.last !== null) {
      const by = now - dial.last;
      // The short way, also where the angles begin anew.
      dial.far += by - 2 * Math.PI * Math.round(by / (2 * Math.PI));
    }
    dial.last = now;
    // Clockwise is on to the next film.
    const steps = Math.round(-dial.far / SLICE);
    if (!dial.moved || steps === dial.steps) return;
    turn(steps - dial.steps);
    dial.steps = steps;
  };

  const grab = (event: PointerEvent) => {
    if (event.button !== 0 || holding) return;
    unlock();
    holding = find(event);
    if (!holding) return;
    finger = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    if (holding === "strip") return;
    press(holding);
    if (holding === "dial") takeDial(event);
  };
  canvas.addEventListener("pointerdown", grab, { signal });
  const letGo = (event: PointerEvent, meant: boolean) => {
    if (event.pointerId !== finger) return;
    finger = -1;
    // Phones only allow sound once a finger lifts, not when it lands.
    if (meant) unlock();
    const held = holding;
    holding = null;
    if (!held) return;
    if (held === "dial") {
      release(held, false);
      if (meant && !dial.moved) turn(1);
      return;
    }
    const on = meant && held === find(event);
    if (held !== "strip") release(held, on);
    else if (on) onSave();
  };
  // A finger that landed on something over the picture stays with that in Safari,
  // even though the picture asked for it. The window hears of it either way.
  window.addEventListener("pointerup", (event) => letGo(event, true), { signal });
  window.addEventListener("pointercancel", (event) => letGo(event, false), { signal });
  window.addEventListener("pointermove", (event) => {
    if (holding === "dial" && event.pointerId === finger) followDial(event);
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const over = holding ?? find(event);
    canvas.dataset.over = over && (over === "strip" || works(over)) ? over : "";
  }, { signal });
  return Object.assign(followMouse({ canvas, signal, still, wake }), {
    /** For a finger that lands on something over the picture. */
    grab,
  });
};
