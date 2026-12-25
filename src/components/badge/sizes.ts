/**
 * The card, measured in dots from its top left corner: right and down are more.
 * In the room, `UNIT` dots are as long as one unit.
 */
export const CARD = { width: 442, height: 707, round: 25 };
export const UNIT = 100;
/** Its thickness in the room: paper between two sheets of clear plastic. */
export const THICK = 0.085;

/** Below this width the words are above the card, and not beside it. */
export const SMALL = 620;

/** The hole that the strap goes through. */
export const SLOT = { x: 221, y: 46, width: 124, height: 34 };
export const STRAP = { width: 0.98, length: 1.72, thick: 0.028 };
/** The press stud, from the hole up along the strap. */
export const STUD = { up: 1.12, radius: 0.39 };

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** What someone can change, and where it is on the card. */
export const PLACES = {
  name: { x: 8, y: 186, width: 262, height: 44 },
  sign: { x: 4, y: 316, width: 434, height: 92 },
  photo: { x: 7, y: 392, width: 428, height: 307 },
} satisfies Record<string, Box>;
export type Field = keyof typeof PLACES;
/** Viphou's own card has no signature, which leaves more for the photo. */
export const HOST_PHOTO: Box = { x: 7, y: 334, width: 428, height: 365 };

/** From dots on the card to its middle, in units of the room. */
export const inRoom = (x: number, y: number): [x: number, y: number] => [
  (x - CARD.width / 2) / UNIT,
  (CARD.height / 2 - y) / UNIT,
];
/** And back. */
export const onCard = (x: number, y: number): [x: number, y: number] => [
  x * UNIT + CARD.width / 2,
  CARD.height / 2 - y * UNIT,
];

/** Which part is there. The line for the name counts first, then the pen. */
export const fieldAt = (x: number, y: number): Field | null => {
  const within = ({ x: left, y: top, width, height }: Box, spare = 0) =>
    x > left - spare && x < left + width + spare && y > top - spare && y < top + height + spare;
  if (within(PLACES.name, 14)) return "name";
  if (within(PLACES.sign)) return "sign";
  return within(PLACES.photo) ? "photo" : null;
};
