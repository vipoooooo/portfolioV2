/** How many times longer a strip is than wide; see `STRIP`. */
const LONG = 5.3;

/**
 * The strips side by side in a picture of this size, all in pixels: how large
 * one is, how far apart they stand, and how far down their middle is. The page
 * lays its own invisible buttons over them.
 */
export const lineupFor = (width: number, height: number, count: number) => {
  const small = width < 620;
  // Above is the button that closes it, and below are the words and the button that saves.
  const [above, below, aside, gap] = small ? [76, 128, 26, 26] : [36, 128, 80, 44];
  const wide = Math.min((height - above - below) / LONG, (width - 2 * aside - (count - 1) * gap) / count);
  const size = { width: Math.max(wide, 1), height: Math.max(wide, 1) * LONG };
  return { ...size, step: size.width + gap, middle: above + (height - above - below) / 2 };
};
