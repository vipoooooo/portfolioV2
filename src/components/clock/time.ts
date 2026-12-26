/** Phnom Penh is seven hours ahead of London in winter, all year round. */
const AHEAD = 7 * 60;
const MINUTE = 60_000;

/** How far each hand has turned from twelve, in parts of a full turn. */
export const handsAt = (now: number) => {
  const minutes = ((now / MINUTE + AHEAD) % (12 * 60) + 12 * 60) % (12 * 60);
  return { hour: minutes / 720, minute: (minutes / 60) % 1, second: minutes % 1 };
};
export type Hands = ReturnType<typeof handsAt>;
