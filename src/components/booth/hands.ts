import { Plane, Raycaster, Vector2, Vector3, type Camera, type Object3D } from "three";
import { FILMS } from "./films";
import { followMouse } from "./lean";
import { FACE, PANELS, spotsOf, type PartName } from "./places";
import type { LayoutName } from "./parts";

/** The view that a finger drags from the camera to the tray and back. All in pixels, down is more. */
export interface Drag {
  /** Whether there is something to see that way. If not, the page may scroll. */
  may: (down: number) => boolean;
  start: () => void;
  move: (down: number) => void;
  end: (speed: number) => void;
}

/** The strips that a hand can take out of the tray. `at` is in the picture, from -1 to 1. */
export interface Take {
  /** `point` is where on the strip the finger is. */
  start: (slot: number, at: Vector2, point: Vector3) => void;
  move: (at: Vector2) => void;
  end: (meant: boolean) => void;
}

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
  /** The strips that can be taken now, by their paper. */
  strips: () => { slot: number; thing: Object3D }[];
  onStrip: (slot: number) => void;
  drag: Drag;
  /** Only on large screens. On phones a finger drags the view. */
  take?: Take;
  /** What the mouse is over now, and which strip. */
  onOver: (over: PartName | "strip" | null, slot: number | null) => void;
  wake: () => void;
}

const SLICE = (2 * Math.PI) / FILMS.length;
/** A finger that moved less than this, in pixels, only tapped the dial. */
const TAP = 7;
/** A strip that is pulled further than this, in pixels, comes along. */
const PULLS = 4;
/** So close to the middle of the dial a finger has no direction. */
const CLOSE = 0.1;

/** Mouse and fingers on the picture: every part of the machine, the strip, and the eye. */
export const watchHands = ({
  canvas, signal, still, camera, layout, alone, unlock, press, release, turn, works, strips, onStrip, drag, take, onOver, wake,
}: Parts) => {
  const rays = new Raycaster();
  const spots = spotsOf(layout, alone);
  const plane = new Plane(new Vector3(0, 0, 1), -FACE);
  /** Where in the picture it is, from -1 to 1. */
  const spotOf = ({ clientX, clientY }: { clientX: number; clientY: number }, aside = 0) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return new Vector2(((clientX + aside - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
  };
  /** Where on the machine it is. */
  const meet = (event: PointerEvent) => {
    rays.setFromCamera(spotOf(event), camera);
    return rays.ray.intersectPlane(plane, new Vector3());
  };
  const find = (event: PointerEvent): PartName | "strip" | null => {
    const met = meet(event);
    const spot = met && spots.find(({ area: [x, y, wide, high] }) =>
      Math.abs(met.x - x) < wide / 2 && Math.abs(met.y - y) < high / 2);
    if (spot) return spot.name;
    return stripAt(event) ? "strip" : null;
  };
  /** The strip that is seen under the finger. */
  const stripAt = (event: PointerEvent) => {
    const all = strips();
    // Of those at the back only an edge is seen, and a thumb may land beside it.
    for (const aside of event.pointerType === "mouse" ? [0] : [0, -10, 10, -20, 20]) {
      rays.setFromCamera(spotOf(event, aside), camera);
      const [hit] = rays.intersectObjects(all.map(({ thing }) => thing), false);
      if (hit) return { slot: all.find(({ thing }) => thing === hit.object)!.slot, point: hit.point };
    }
    return null;
  };

  let shown = "";
  /** Tells the page, for the shape of the mouse, and the machine. */
  const show = (over: PartName | "strip" | "held" | "", slot: number | null) => {
    canvas.dataset.over = over;
    if (over === "held" || shown === `${over}${slot}`) return;
    shown = `${over}${slot}`;
    onOver(over || null, over === "strip" ? slot : null);
  };

  let holding: PartName | "strip" | null = null;
  /** The finger that holds it. Others do not count. */
  let finger = -1;
  let taken: { slot: number; point: Vector3 } | null = null;
  /** The strip is out of the tray. */
  let takes = false;
  /** Where it landed, and whether it drags the view by now. */
  let from = { x: 0, y: 0, last: 0, time: 0, speed: 0, drags: false };
  /** The dial under the finger: its middle, where the finger was, and how far it went. */
  let dial = { x: 0, y: 0, last: null as number | null, far: 0, steps: 0, from: [0, 0], moved: false };
  const angleOn = (event: PointerEvent) => {
    const met = meet(event);
    if (!met || Math.hypot(met.x - dial.x, met.y - dial.y) < CLOSE) return null;
    return Math.atan2(met.y - dial.y, met.x - dial.x);
  };
  const takeDial = (event: PointerEvent) => {
    const { x, y } = PANELS[layout].dial;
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
    if (event.button !== 0 || finger !== -1) return;
    unlock();
    holding = find(event);
    finger = event.pointerId;
    from = { x: event.clientX, y: event.clientY, last: event.clientY, time: event.timeStamp, speed: 0, drags: false };
    taken = holding === "strip" ? stripAt(event) : null;
    canvas.setPointerCapture(event.pointerId);
    if (!holding || holding === "strip") return;
    press(holding);
    if (holding === "dial") takeDial(event);
  };
  canvas.addEventListener("pointerdown", grab, { signal });
  const isDrag = (x: number, y: number, far: number) =>
    holding !== "dial" && Math.abs(y - from.y) > far && Math.abs(y - from.y) > Math.abs(x - from.x) && drag.may(y - from.y);
  const followStrip = (event: PointerEvent) => {
    if (!takes) {
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < PULLS) return;
      takes = true;
      take!.start(taken!.slot, spotOf(event), taken!.point);
      show("held", null);
    }
    take!.move(spotOf(event));
  };
  const followDrag = (event: PointerEvent) => {
    if (!from.drags) {
      if (!isDrag(event.clientX, event.clientY, TAP)) return;
      from.drags = true;
      // Whatever was under the finger was not meant.
      if (holding && holding !== "strip") release(holding, false);
      holding = null;
      drag.start();
    }
    const seconds = Math.max(event.timeStamp - from.time, 1) / 1000;
    from.speed += ((event.clientY - from.last) / seconds - from.speed) * 0.5;
    [from.last, from.time] = [event.clientY, event.timeStamp];
    drag.move(event.clientY - from.y);
  };
  // Phones scroll the page with the first move, unless that is claimed right then.
  canvas.addEventListener("touchmove", (event) => {
    const [{ clientX, clientY }] = event.touches;
    if (event.touches.length === 1 && (from.drags || (take && holding === "strip") || isDrag(clientX, clientY, 0))) event.preventDefault();
  }, { signal, passive: false });
  const letGo = (event: PointerEvent, meant: boolean) => {
    if (event.pointerId !== finger) return;
    finger = -1;
    // Phones only allow sound once a finger lifts, not when it lands.
    if (meant) unlock();
    const held = holding;
    holding = null;
    if (takes) {
      takes = false;
      take!.end(meant);
      show("", null);
      return;
    }
    if (from.drags) {
      from.drags = false;
      // A finger that rested before it let go did not push.
      drag.end(event.timeStamp - from.time > 80 ? 0 : from.speed);
      return;
    }
    if (!held) return;
    if (held === "dial") {
      release(held, false);
      if (meant && !dial.moved) turn(1);
      return;
    }
    const on = meant && held === find(event);
    if (held !== "strip") release(held, on);
    else if (on && taken && taken.slot === stripAt(event)?.slot) onStrip(taken.slot);
  };
  // A finger that landed on something over the picture stays with that in Safari,
  // even though the picture asked for it. The window hears of it either way.
  window.addEventListener("pointerup", (event) => letGo(event, true), { signal });
  window.addEventListener("pointercancel", (event) => letGo(event, false), { signal });
  window.addEventListener("pointermove", (event) => {
    if (event.pointerId !== finger) return;
    if (holding === "dial") followDial(event);
    else if (take && holding === "strip") followStrip(event);
    else followDrag(event);
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    if (takes) return;
    const over = holding ?? find(event);
    show(over && (over === "strip" || works(over)) ? over : "", stripAt(event)?.slot ?? null);
  }, { signal });
  canvas.addEventListener("pointerleave", () => !takes && show("", null), { signal });
  return Object.assign(followMouse({ canvas, signal, still, wake }), {
    /** For a finger that lands on something over the picture. */
    grab,
  });
};
