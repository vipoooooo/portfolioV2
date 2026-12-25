/**
 * The row in a picture of this size, all in pixels: how large the cover in the
 * middle is, how far apart they stand, and how far down their middle is. The
 * page lays its own invisible row of buttons over it.
 */
export const rowFor = (width: number, height: number) => {
  const size = Math.round(Math.min(width * 0.64, height * 0.5));
  return { size, step: size + (width < 520 ? 30 : 56), middle: Math.round(height * 0.42) };
};
