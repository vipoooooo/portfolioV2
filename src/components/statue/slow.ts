/** So many pieces coming off in one moment are worth a closer look. */
export const WORTH = 12;
/** How slow, for how long, and how long it takes to get going again. */
const SLOW = 0.12;
const HOLD = 0.9;
const BACK = 0.5;

/** How fast time goes, so many real seconds after a great break. */
export const paceAfter = (seconds: number) => {
  const t = Math.min(Math.max((seconds - HOLD) / BACK, 0), 1);
  return SLOW + (1 - SLOW) * t * t * (3 - 2 * t);
};
