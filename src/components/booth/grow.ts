export interface Motion {
  at: number;
  /** Per second. */
  speed: number;
}

/** How tight the spring is. At this it has all but arrived after half a second. */
const TIGHT = 13;
/** After a hold-up it goes on from where it was, and does not leap. */
const LONGEST = 1 / 30;
const NEAR = 0.0008;

/** A spring that never swings past its end. Whoever turns it around keeps its speed. */
export const step = ({ at, speed }: Motion, to: number, seconds: number): Motion => {
  const time = Math.min(seconds, LONGEST);
  const off = at - to;
  const push = speed + TIGHT * off;
  const left = (off + push * time) * Math.exp(-TIGHT * time);
  const next = push * Math.exp(-TIGHT * time) - TIGHT * left;
  return Math.abs(left) < NEAR && Math.abs(next) < TIGHT * NEAR ? { at: to, speed: 0 } : { at: to + left, speed: next };
};
