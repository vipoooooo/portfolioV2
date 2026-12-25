import { Vector3 } from "three";
import type { Body } from "./body";
import type { Sound } from "./sound";
import type { View } from "./view";

/** A finger that rests this long, in milliseconds, takes hold of the card. */
const HOLD = 180;
/** Less than this, in pixels, is a tap and not a pull. */
const SLACK = 7;
/** A tap is over within so many milliseconds. */
const QUICK = 350;
/** A held card comes this much closer to the viewer. */
const LIFT = 1.3;

interface Grip {
  id: number;
  x: number;
  y: number;
  since: number;
  held: boolean;
  moved: boolean;
  timer?: ReturnType<typeof setTimeout>;
}

interface Parts {
  canvas: HTMLCanvasElement;
  body: Body;
  sound: Sound;
  /** The view changes with the size of the window. */
  view: () => View;
  still: boolean;
  /** Whether the card hangs there for anyone to pull. */
  free: () => boolean;
  onTap: () => void;
  /** Something moves again. */
  wake: () => void;
  signal: AbortSignal;
}

/** What hands do with a card that hangs: pull it, brush past it, or tap it. */
export const makeHands = ({ canvas, body, sound, view, still, free, onTap, wake, signal }: Parts) => {
  let grip: Grip | null = null;
  const at = (event: { clientX: number; clientY: number }) => {
    const { left, top } = canvas.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top] as const;
  };
  const follow = (x: number, y: number) => body.drag(view().at(x, y, LIFT));
  const take = () => {
    if (!grip || grip.held) return;
    const hit = view().hit(grip.x, grip.y, body.card);
    if (!hit) return;
    grip.held = true;
    canvas.dataset.held = "";
    body.grab(hit.point);
    follow(grip.x, grip.y);
    sound.play("grab");
    wake();
  };
  const letGo = () => {
    if (!grip) return;
    clearTimeout(grip.timer);
    if (grip.held) {
      body.release();
      if (grip.moved) sound.play("reel");
    }
    grip = null;
    delete canvas.dataset.held;
    wake();
  };
  const listen = <Kind extends keyof HTMLElementEventMap>(kind: Kind, act: (event: HTMLElementEventMap[Kind]) => void) =>
    canvas.addEventListener(kind, act, { signal });

  listen("pointerdown", (event) => {
    if (event.button !== 0 || grip || !free()) return;
    sound.unlock();
    const [x, y] = at(event);
    if (!view().hit(x, y, body.card)) return;
    grip = { id: event.pointerId, x, y, since: performance.now(), held: false, moved: false };
    if (event.pointerType !== "touch") {
      canvas.setPointerCapture(event.pointerId);
      take();
    } else grip.timer = setTimeout(take, HOLD);
  });
  listen("pointermove", (event) => {
    const [x, y] = at(event);
    if (grip && event.pointerId === grip.id) {
      if (Math.hypot(x - grip.x, y - grip.y) > SLACK) grip.moved = true;
      // A finger that goes sideways pulls; up and down it turns the page.
      if (!grip.held && Math.abs(x - grip.x) > SLACK) take();
      if (grip?.held) follow(x, y);
      return;
    }
    if (event.pointerType !== "mouse" || !free()) return;
    const hit = view().hit(x, y, body.card);
    canvas.toggleAttribute("data-over", !!hit);
    if (!hit || still) return;
    // A pointer that brushes past gives it a small push.
    const [dx, dy] = [event.movementX, -event.movementY].map((far) => Math.min(Math.max(far, -30), 30) * 0.008);
    body.push(hit.point, new Vector3(dx, dy, -Math.hypot(dx, dy) * 0.5));
    wake();
  });
  listen("pointerup", (event) => {
    if (event.pointerId !== grip?.id) return;
    const tapped = !grip.moved && performance.now() - grip.since < QUICK;
    letGo();
    if (tapped) onTap();
  });
  listen("pointercancel", (event) => event.pointerId === grip?.id && letGo());
  // Once a finger has hold of it, the page no longer scrolls along.
  canvas.addEventListener("touchmove", (event) => {
    if (grip?.held && event.cancelable) event.preventDefault();
  }, { signal, passive: false });

  return { at, letGo };
};
