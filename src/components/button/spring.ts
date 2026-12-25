/** How long one swing takes, in seconds. */
const SWING = 0.42;
/** Closer to its place than this, it counts as there. */
const NEAR = 0.006;

const strength = (2 * Math.PI) / SWING;
/** 1 stops at once, and less swings on. */
const holdOf = (bounce: number) => 1 - bounce;

/** The push and the hold of a spring, for working it out step by step. */
export const springOf = (bounce: number) => ({
  stiffness: strength ** 2,
  damping: 2 * holdOf(bounce) * strength,
});

/** How far a spring is after so many seconds, on its way from 0 to 1. */
export const springAt = (bounce: number, seconds: number) => {
  const hold = holdOf(bounce);
  const fade = Math.exp(-hold * strength * seconds);
  if (hold >= 1) return 1 - fade * (1 + strength * seconds);
  const pace = strength * Math.sqrt(1 - hold * hold);
  const lag = (hold * strength) / pace;
  return 1 - fade * (Math.cos(pace * seconds) + lag * Math.sin(pace * seconds));
};

/** When it has come to rest, in seconds. */
export const settles = (bounce: number) => {
  const hold = holdOf(bounce);
  const rest = hold >= 1 ? 7.4 : Math.log(1 / (NEAR * Math.sqrt(1 - hold * hold)));
  return Math.round((rest / (hold * strength)) * 100) / 100;
};

/** The same spring as an easing for style sheets. */
export const toLinear = (bounce: number) => {
  const long = settles(bounce);
  // Enough points for every swing to stay smooth.
  const points = Math.min(Math.max(Math.round(long * 30), 18), 48);
  const at = Array.from({ length: points - 1 }, (_, i) =>
    String(Number(springAt(bounce, ((i + 1) / points) * long).toFixed(3)))
  );
  return `linear(0, ${at.join(", ")}, 1)`;
};
