import { SIZES, type LayoutName } from "./parts";

/** Parts that hands can use, besides the strip. */
export type PartName = "button" | "dial" | "stop" | "save" | "key" | "maker";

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
  /** Steel plates, with a screw at each end or in each corner. The first one is for the sign. */
  boards: { area: Area; screws: 2 | 4 }[];
  /** The dark glass with letters that glow. */
  sign: Area;
  /** So far the sign, with its plate, moves along to the tray. Phones never see both places at once. */
  glide: number;
  dials: Dial[];
  stop: { x: number; y: number; r: number };
  save: { area: Area; word: string; size: number };
  /** The tiny button that fills the screen, and lets go of it again. */
  keys: { x: number; y: number; r: number; words: [page: string, full: string]; size: number }[];
  /** Who made it, painted on the wall. `strong` is how well it can be seen, up to 1. */
  maker: { x: number; y: number; size: number; strong: number };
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
    sign: [-2.63, -4.785, 5.47, 0.42],
    glide: 0,
    dials: [{ x: 0.985, y: -3.065, r: 0.35, label: [0.985, -3.805, 1.1, 0.25], face: WIDE.face }],
    stop: { x: lampsOf("wide") - 0.3, y: -3.705, r: 0.115 },
    save: { area: [WIDE.tray[0], -4.785, 1.7, 0.4], word: "SAVE STRIP", size: 0.19 },
    keys: [{ x: 0.36, y: -4.785, r: 0.095, words: ["FULL SCREEN", "CLOSE"], size: 0.125 }],
    maker: { x: WIDE.window[0], y: -5.43, size: 0.16, strong: 0.5 },
    again: null,
  },
  tall: {
    boards: [
      { area: [0, -5.5, 5.3, 0.8], screws: 2 },
      { area: [0, -16.82, 5.3, 1.5], screws: 4 },
    ],
    sign: [-0.565, -5.5, 3.41, 0.46],
    glide: -2.975,
    dials: [
      { x: 1.68, y: -3.83, r: 0.33, label: [1.68, -4.52, 1.12, 0.25], face: TALL.face },
      { x: -1.72, y: -16.63, r: 0.33, label: [-1.72, -17.31, 1.12, 0.25], face: FACE },
    ],
    stop: { x: lampsOf("tall") - 0.3, y: -4.45, r: 0.115 },
    save: { area: [0, -16.84, 1.7, 0.72], word: "SAVE", size: 0.3 },
    keys: [{ x: 1.42, y: -5.5, r: 0.105, words: ["FULL", "CLOSE"], size: 0.14 }],
    maker: { x: 0, y: 5.13, size: 0.15, strong: 0.3 },
    again: { x: 1.72, y: -16.68, r: 0.3, low: -17.31 },
  },
};

/** On a page of its own the booth is as large as it gets, so nothing has to fill the screen, and the sign gets that room. */
export const panelFor = (layout: LayoutName, alone: boolean): Panel => {
  const panel = PANELS[layout];
  if (!alone) return panel;
  const [x, y, wide, high] = panel.sign;
  const middle = panel.boards[0].area[0];
  return { ...panel, keys: [], sign: [middle, y, wide + 2 * (middle - x), high] };
};

/** Where a finger finds a part. Tiny parts are found from further away. */
export interface Spot {
  name: PartName;
  area: Area;
  /** Whether it is seen at this stop: the camera, 0, or the tray, 1. */
  stops: number[];
}

export const spotsOf = (layout: LayoutName, alone = false): Spot[] => {
  const { boards, dials, stop, save, keys, maker, again, glide } = panelFor(layout, alone);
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
    ...keys.flatMap(({ x, y, words, size }): Spot[] => {
      const wide = 0.3 + Math.max(...words.map((word) => word.length)) * size * 0.92;
      const key = (down: number, stops: number[]): Spot => ({ name: "key", area: [x - 0.18 + wide / 2, y + down, wide, high], stops });
      // It moves along with the sign.
      return glide ? [key(0, [0]), key(glide, [1])] : [key(0, [0, 1])];
    }),
    // It leads to the portfolio, and there it is only a name.
    ...(alone ? [{ name: "maker" as const, area: [maker.x, maker.y - 0.02, maker.size * 13, 0.54] as Area, stops: at(0) }] : []),
  ];
};
