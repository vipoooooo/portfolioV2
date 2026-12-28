/**
 * How far from the window a heavy piece is set up, and how far away it may be put
 * away again, in pixels. That only happens when there are more than `most`.
 */
interface Reach {
  near: number;
  far: number;
  most: number;
}

export const onPhone = () => window.matchMedia("(pointer: coarse)").matches;

/** The graphics card had to give something up on this page. */
let short = false;
export const runShort = () => void (short = true);

/**
 * A computer keeps every piece. A phone only has the memory for a few: the
 * one on screen and its neighbours, and after it ran short for the one on screen alone.
 */
export const reach = (): Reach => {
  if (!onPhone()) return { near: 700, far: Infinity, most: Infinity };
  return short ? { near: -80, far: 160, most: 1 } : { near: 350, far: 520, most: 3 };
};

/** How far an element is from the window, up or down. */
export const farFrom = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return Math.max(top - window.innerHeight, -bottom, 0);
};
