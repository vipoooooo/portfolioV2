/**
 * How far from the window a heavy piece is set up, and how far away it is put
 * away again, in pixels.
 */
interface Reach {
  near: number;
  far: number;
}

export const onPhone = () => window.matchMedia("(pointer: coarse)").matches;

/** The graphics card had to give something up on this page. */
let short = false;
export const runShort = () => void (short = true);

/**
 * A computer keeps every piece. A phone only has the memory for the one on
 * screen and its neighbours, and after it ran short for the one on screen alone.
 */
export const reach = (): Reach => {
  if (!onPhone()) return { near: 700, far: Infinity };
  return short ? { near: -80, far: 160 } : { near: 350, far: 520 };
};

/** How far an element is from the window, up or down. */
export const farFrom = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return Math.max(top - window.innerHeight, -bottom, 0);
};
