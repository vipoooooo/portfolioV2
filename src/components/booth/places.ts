import { SIZES, type LayoutName } from "./parts";

/** Parts that hands can use, besides the strip. */
export type PartName = "button" | "dial" | "stop" | "save" | "key" | "badge";

/** The middle of something, then its width and its height, as in `Sizes`. */
type Area = [x: number, y: number, wide: number, high: number];

interface Dial {
  x: number;
  y: number;
  r: number;
  /** The lit label with the name of the film. */
  label: Area;
  /** How far the steel behind it stands out from the wall. */
  face: number;
}

/**
 * What was added to the machine after it was modelled: two plates below it, and
 * what is on them. Phones look at the tray alone once the strip falls, so there
 * most of it is on the machine twice.
 */
interface Panel {
  /** Steel plates, with a screw at each end or in each corner. */
  boards: { area: Area; screws: 0 | 2 | 4 }[];
  /** The dark glass with letters that glow. */
  sign: Area;
  dials: Dial[];
  stop: { x: number; y: number; r: number };
  save: { area: Area; word: string; size: number };
  /** The tiny button that fills the screen, and there copies the link. */
  keys: { x: number; y: number; r: number; words: [page: string, full: string]; size: number; says: boolean }[];
  badges: Area[];
  /** The big button once more, for four more photos. */
  again: { x: number; y: number; r: number; low: number } | null;
}

/** How far the front of the new plates stands out from the wall. */
export const FACE = 0.05;

const lampsOf = (layout: LayoutName) => (SIZES[layout].lamps[1][0] + SIZES[layout].lamps[2][0]) / 2;
const [WIDE, TALL] = [SIZES.wide, SIZES.tall];

export const PANELS: Record<LayoutName, Panel> = {
  wide: {
    boards: [
      { area: [WIDE.plate[0], -4.785, 7.8, 0.72], screws: 2 },
      { area: [WIDE.tray[0], -4.785, 2.75, 0.72], screws: 2 },
    ],
    sign: [-3.395, -4.785, 3.9, 0.42],
    dials: [{ x: 0.985, y: -3.065, r: 0.35, label: [0.985, -3.805, 1.1, 0.25], face: WIDE.face }],
    stop: { x: lampsOf("wide") - 0.3, y: -3.705, r: 0.115 },
    save: { area: [WIDE.tray[0], -4.785, 1.7, 0.4], word: "SAVE STRIP", size: 0.19 },
    keys: [{ x: -1.015, y: -4.785, r: 0.095, words: ["FULL SCREEN", "COPY LINK"], size: 0.125, says: false }],
    badges: [[1.025, -4.785, 1.26, 0.48]],
    again: null,
  },
  tall: {
    boards: [
      { area: [0, -5.5, 5.3, 0.8], screws: 2 },
      { area: [0, -16.82, 5.3, 1.5], screws: 4 },
      { area: [-1.93, TALL.sign[1], 1.24, 0.62], screws: 0 },
    ],
    sign: [-1.15, -5.5, 2.24, 0.46],
    dials: [
      { x: 1.68, y: -3.83, r: 0.33, label: [1.68, -4.52, 1.12, 0.25], face: TALL.face },
      { x: -1.72, y: -16.63, r: 0.33, label: [-1.72, -17.31, 1.12, 0.25], face: FACE },
    ],
    stop: { x: lampsOf("tall") - 0.3, y: -4.45, r: 0.115 },
    save: { area: [0, -16.84, 1.7, 0.72], word: "SAVE", size: 0.3 },
    keys: [
      { x: 0.29, y: -5.5, r: 0.105, words: ["FULL", "LINK"], size: 0.14, says: false },
      { x: -2.33, y: TALL.sign[1], r: 0.105, words: ["FULL", "LINK"], size: 0.14, says: true },
    ],
    badges: [[1.7, -5.5, 1.16, 0.52], [1.93, TALL.sign[1], 1.24, 0.62]],
    again: { x: 1.72, y: -16.68, r: 0.3, low: -17.31 },
  },
};

/** Where a finger finds a part. Tiny parts are found from further away. */
export interface Spot {
  name: PartName;
  area: Area;
  /** Whether it is seen at this stop: the camera, 0, or the tray, 1. */
  stops: number[];
}

export const spotsOf = (layout: LayoutName): Spot[] => {
  const { boards, dials, stop, save, keys, badges, again } = PANELS[layout];
  const [x, y, r] = SIZES[layout].button;
  /** On large screens everything is seen all the time. */
  const at = (i: number) => (layout === "wide" ? [0, 1] : [i]);
  const high = boards[0].area[3];
  return [
    { name: "button", area: [x, y, 2.5 * r, 2.5 * r], stops: at(0) },
    ...(again ? [{ name: "button" as const, area: [again.x, again.y - 0.1, 1.3, 1.2] as Area, stops: at(1) }] : []),
    ...dials.map(({ x, y, r, label }, i): Spot => {
      const [top, low] = [y + 1.5 * r, label[1] - label[3] / 2 - 0.05];
      return { name: "dial", area: [x, (top + low) / 2, 1.2, top - low], stops: at(i) };
    }),
    { name: "stop", area: [stop.x + 0.28, stop.y - 0.03, 1.15, 0.56], stops: at(0) },
    { name: "save", area: [save.area[0], save.area[1], save.area[2] + 0.2, save.area[3] + 0.3], stops: at(1) },
    ...keys.map(({ x, y, words, size }, i): Spot => {
      const wide = 0.3 + Math.max(...words.map((word) => word.length)) * size * 0.92;
      return { name: "key", area: [x - 0.18 + wide / 2, y, wide, high], stops: at(i) };
    }),
    ...badges.map(([x, y, wide], i): Spot => ({ name: "badge", area: [x, y, wide, high], stops: at(i) })),
  ];
};
