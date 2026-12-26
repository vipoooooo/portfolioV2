import type { Evening } from "./evening";

/** Another piece has to show so much more before the light goes over to it. */
const MORE = 1.1;

const pieces = new Map<Element, (main: boolean) => void>();
let main: Element | null = null;
let frame = 0;
let sizes: ResizeObserver | null = null;

/** How much of it is in the window, in square pixels. */
const shown = (piece: Element) => {
  const { top, bottom, left, right } = piece.getBoundingClientRect();
  const high = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  const wide = Math.min(right, window.innerWidth) - Math.max(left, 0);
  return Math.max(high, 0) * Math.max(wide, 0);
};

const look = () => {
  frame = 0;
  let next = main && pieces.has(main) ? main : null;
  let most = next ? shown(next) * MORE : 0;
  if (!most) next = null;
  for (const piece of pieces.keys()) {
    const much = piece === next ? 0 : shown(piece);
    if (much > most) [next, most] = [piece, much];
  }
  if (next === main) return;
  const before = main;
  main = next;
  if (before) pieces.get(before)?.(false);
  if (next) pieces.get(next)?.(true);
};
const soon = () => {
  frame ||= requestAnimationFrame(look);
};

/** Tells whenever this piece becomes the one that fills most of the window, or stops being it. */
const watch = (piece: Element, tell: (main: boolean) => void) => {
  if (!pieces.size) {
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    // The photo booth can fill the window without any scrolling.
    sizes = new ResizeObserver(soon);
  }
  pieces.set(piece, tell);
  sizes?.observe(piece);
  look();
  return () => {
    pieces.delete(piece);
    sizes?.unobserve(piece);
    if (main === piece) main = null;
    if (pieces.size) return soon();
    window.removeEventListener("scroll", soon);
    window.removeEventListener("resize", soon);
    sizes?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
  };
};

/**
 * Only the piece that someone is looking at has its spotlight on at night; those
 * above and below it wait in the dark. `changed` has to draw it again. Returns
 * how to stop.
 */
export const lightMain = (piece: Element, evening: Evening, changed: () => void) => {
  const stop = watch(piece, (now) => {
    evening.shine(now);
    changed();
  });
  // As it starts there is no show.
  evening.shine(main === piece);
  evening.step(Infinity);
  return stop;
};
