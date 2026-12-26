import type { Box } from "../badge/sizes";
import { ABOVE, TALL, WIDE, type Spot } from "../badge/view";

/** The card in the hand is larger than on its cord, but not by more than this. */
const LARGER = 1.25;
/** Free around the card in the hand. */
const ROOM = 16;

export interface Free {
  top: number;
  bottom: number;
  right: number;
}

export interface Spots {
  /** Where it hangs. */
  hang: Spot;
  /** Where it is held to show its back. */
  show: Spot;
}

/**
 * Where the card is in a picture of this size. `place` is where the page left
 * room for it, and `free` what is covered at each edge: by the bar, the buttons or
 * the work beside it.
 */
export const spotsIn = ([width, height]: [number, number], place: Box, free: Free): Spots => {
  const unit = Math.max(Math.min(place.width / WIDE, place.height / (TALL + ABOVE)), 1);
  // The clip is level with the top of its place, and so with the work beside it.
  const hang = { x: place.x + place.width / 2, y: place.y + (ABOVE + TALL / 2) * unit, unit };

  const fits = Math.min(unit * LARGER, (width - free.right - 2 * ROOM) / WIDE, (height - free.top - free.bottom - 2 * ROOM) / TALL);
  // A smaller card would be further away, and there is the wall.
  const large = Math.max(fits, unit * 1.04);
  const half = { x: (WIDE * large) / 2 + ROOM, y: (TALL * large) / 2 + ROOM };
  const show = {
    x: Math.min(Math.max(hang.x, half.x), width - free.right - half.x),
    y: Math.min(Math.max(hang.y, free.top + half.y), height - free.bottom - half.y),
    unit: large,
  };
  return { hang, show };
};

/** The edges of a card at this spot, in pixels. */
export const edgesOf = ({ x, y, unit }: Spot): Box => ({
  x: x - (WIDE * unit) / 2, y: y - (TALL * unit) / 2, width: WIDE * unit, height: TALL * unit,
});
