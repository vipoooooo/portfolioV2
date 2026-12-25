/**
 * How the lever moves. It is a spring that belongs to one of two sides: up is 0
 * and down is 1. A finger can push it, but only past the middle does it change
 * sides, and then it snaps over by itself.
 */

/** So fast that it is over in 0.12 s, and it shoots past by a tenth. */
const PULL = 27.5 ** 2;
const HOLD = 2 * 0.6 * 27.5;
/** How far it gives when someone presses it. */
const LEAN = 0.16;
/** Before the middle it moves less than the finger: it resists. */
const GIVE = 0.8;
/** This far past the middle it goes over, so that it cannot flutter there. */
const OVER = 0.05;
/** Past the end it hardly moves. */
const END = 0.04;

type Side = 0 | 1;
const other = (side: Side): Side => (side ? 0 : 1);

interface Parts {
  down: boolean;
  /** For people who want less motion: no pictures in between. */
  still: boolean;
  /** Shows the lever at this place. */
  show: (at: number) => void;
  /** The lever has just passed the middle. */
  onSnap: (down: boolean) => void;
}

export const makeToggle = ({ down, still, show, onSnap }: Parts) => {
  /** Where it belongs, and which of the two sides has been reported. */
  let side: Side = down ? 1 : 0;
  let told = side;
  let from = side;
  let at: number = side;
  let to: number = side;
  let speed = 0;
  let frame = 0;
  let last = 0;

  const tell = () => {
    const now: Side = at > 0.5 ? 1 : 0;
    if (now === told || now !== side) return;
    told = now;
    onSnap(now === 1);
  };

  const step = (time: number) => {
    // Small steps, so that it stays the same spring when pictures are dropped.
    let left = Math.min((time - last) / 1000, 0.25);
    last = time;
    for (; left > 0; left -= 0.004) {
      const by = Math.min(left, 0.004);
      speed += ((to - at) * PULL - speed * HOLD) * by;
      at += speed * by;
    }
    const rests = Math.abs(to - at) < 0.004 && Math.abs(speed) < 0.05;
    if (rests) {
      at = to;
      speed = 0;
    }
    show(at);
    tell();
    frame = rests ? 0 : requestAnimationFrame(step);
  };

  const move = (place: number) => {
    to = place;
    if (still) {
      at = side;
      show(at);
      tell();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  };

  show(at);
  return {
    /** A finger is on it. */
    press: () => {
      from = side;
      move(side ? 1 - LEAN : LEAN);
    },
    /** The finger has moved by so much, where 1 is from one side to the other. */
    drag: (by: number) => {
      const finger = from + by;
      if (side ? finger < 0.5 - OVER : finger > 0.5 + OVER) side = other(side);
      const pushed = side ? 1 - finger : finger;
      const given = Math.max(pushed * GIVE, -END);
      move(side ? 1 - given : given);
    },
    /** Lets go: it falls back to its own side. */
    release: () => move(side),
    /** Over to the other side. */
    flip: () => {
      side = other(side);
      move(side);
    },
    /** The light was changed by something else. */
    follow: (now: boolean) => {
      if (told === (now ? 1 : 0)) return;
      side = told = now ? 1 : 0;
      move(side);
    },
    stop: () => cancelAnimationFrame(frame),
  };
};
export type Toggle = ReturnType<typeof makeToggle>;
