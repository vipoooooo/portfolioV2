import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import type { Files } from "./model";
import { Motion } from "./motion";
import { makeStage } from "./stage";
import { handsAt } from "./time";
import type { Spare } from "./view";

/** The hands alone need no more pictures than this in a second. */
const CALM = 1 / 32;

interface Parts {
  canvas: HTMLCanvasElement;
  files: Files;
  still: boolean;
  /** Room for the words, for a picture of this width. */
  spare: (width: number) => Spare;
}

/** Runs the clock for as long as it is on the screen. */
export const startScene = ({ canvas, files, still, spare }: Parts) => {
  const stage = makeStage(canvas, files);
  const motion = new Motion(still);
  const evening = new Evening(isNight(), still);
  let seen = false;
  let ready = false;
  let stopped = false;
  let frame = 0;
  let last = 0;
  let waited = 0;
  let from: { id: number; x: number } | null = null;

  const draw = () => {
    const hands = handsAt(Date.now());
    // Without motion the second hand ticks instead of gliding.
    if (still) hands.second = Math.floor(hands.second * 60) / 60;
    stage.draw({ hands: motion.hands(hands), turn: motion.turn, dark: evening.dark, lamp: evening.lamp });
  };
  const loop = (time: number) => {
    frame = requestAnimationFrame(loop);
    const seconds = last ? Math.min((time - last) / 1000, 0.1) : 0;
    last = time;
    waited += seconds;
    const calm = motion.resting && evening.resting;
    motion.step(seconds);
    evening.step(seconds);
    if (calm && waited < (still ? 0.5 : CALM)) return;
    waited = 0;
    draw();
  };
  const wake = () => {
    const wanted = seen && ready;
    if (wanted === frame > 0) return;
    cancelAnimationFrame(frame);
    last = 0;
    frame = wanted ? requestAnimationFrame(loop) : 0;
  };

  const measure = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    stage.fit(clientWidth, clientHeight, spare(clientWidth));
    if (ready) draw();
  };
  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([{ isIntersecting }]) => {
    seen = isIntersecting;
    wake();
  });
  sight.observe(canvas);
  let appeared = () => {};
  /** Resolves with the first picture. */
  const shown = new Promise<void>((done) => (appeared = done));
  const appear = () => {
    if (stopped) return;
    ready = true;
    draw();
    wake();
    appeared();
  };
  stage.warm(isNight(), appear).catch(appear);

  const down = (event: PointerEvent) => {
    if (event.button !== 0 || from) return;
    from = { id: event.pointerId, x: event.clientX };
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.held = "";
    motion.hold();
  };
  const move = (event: PointerEvent) => {
    if (from) {
      if (event.pointerId === from.id) motion.drag(event.clientX - from.x);
      return;
    }
    if (event.pointerType !== "mouse") return;
    const { left, width } = canvas.getBoundingClientRect();
    motion.look(((event.clientX - left) / width) * 2 - 1);
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== from?.id) return;
    from = null;
    delete canvas.dataset.held;
    motion.release();
  };
  const leave = () => motion.look(0);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", leave);
  const deaf = onNight(() => {
    evening.turn(isNight());
    waited = CALM * 100;
  });

  return {
    shown,
    stop: () => {
      stopped = true;
      ready = false;
      cancelAnimationFrame(frame);
      deaf();
      sizes.disconnect();
      sight.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      stage.dispose();
    },
  };
};
