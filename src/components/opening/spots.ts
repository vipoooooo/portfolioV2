import type { Box } from "../badge/sizes";
import { ABOVE, TALL, WIDE, type Spot } from "../badge/view";

/** How much closer the camera is at first, on a wide and on a narrow screen. */
const CLOSER = { wide: 1.4, narrow: 1.22 };
/** Then the middle of the picture is this far above the middle of the card. */
const FOCUS = 0.2;
/** The card in the hand is larger than on its cord, but not by more than this. */
const LARGER = 1.25;
/** Free around the card in the hand. */
const ROOM = 16;

/** The light goes on below the first screen, behind the work, for this part of its height. */
export const SPILL = 0.6;

export interface Spots {
  /** Where it hangs. */
  hang: Spot;
  /** Where it is held to show its back. */
  show: Spot;
  /** Where the camera begins, close by. */
  close: Spot;
}

/**
 * Where the card is in a picture of this size. `place` is where the page left
 * room for it, and `free` what the bar above and the buttons below cover.
 */
export const spotsIn = ([width, height]: [number, number], place: Box, free: { top: number; bottom: number }): Spots => {
  const unit = Math.max(Math.min(place.width / WIDE, place.height / (TALL + ABOVE)), 1);
  const hang = { x: place.x + place.width / 2, y: place.y + place.height - (TALL * unit) / 2, unit };

  const fits = Math.min(unit * LARGER, (width - 2 * ROOM) / WIDE, (height - free.top - free.bottom - 2 * ROOM) / TALL);
  // A smaller card would be further away, and there is the wall.
  const large = Math.max(fits, unit * 1.04);
  const half = { x: (WIDE * large) / 2 + ROOM, y: (TALL * large) / 2 + ROOM };
  const show = {
    x: Math.min(Math.max(hang.x, half.x), width - half.x),
    y: Math.min(Math.max(hang.y, free.top + half.y), height - free.bottom - half.y),
    unit: large,
  };

  const near = unit * (width <= 860 ? CLOSER.narrow : CLOSER.wide);
  return { hang, show, close: { x: hang.x, y: height / 2 + FOCUS * near, unit: near } };
};

/** Between two spots. The size changes by parts, so that it looks even. */
export const between = (a: Spot, b: Spot, t: number): Spot => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  unit: a.unit * (b.unit / a.unit) ** t,
});

/** The edges of a card at this spot, in pixels. */
export const edgesOf = ({ x, y, unit }: Spot): Box => ({
  x: x - (WIDE * unit) / 2, y: y - (TALL * unit) / 2, width: WIDE * unit, height: TALL * unit,
});
