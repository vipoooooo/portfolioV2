import { SIZES, type LayoutName } from "./parts";

/** Parts that hands can use, besides the strip. */
export type PartName = "button" | "dial" | "save" | "all" | "look" | "key" | "maker";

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

/** A wide key of milky plastic that lights up. */
interface Key {
  area: Area;
  word: string;
  size: number;
}

/**
 * What was added to the machine after it was modelled: the plates below it, and
 * what is on them. Phones look at the camera or at the tray, so there the sign
 * and the dial are on the machine twice. Nothing ever moves but the eye.
 */
interface Panel {
  /** Steel plates, with a screw at each end or in each corner. */
  boards: { area: Area; screws: 2 | 4 }[];
  /** The dark glass with letters that glow: where the camera is, and where the tray is. */
  signs: Area[];
  dials: Dial[];
  /** For the strip in front, and for all of them. */
  save: Key;
  all: Key;
  /** The tiny button that fills the screen, and lets go of it again. */
  keys: { x: number; y: number; r: number; words: [page: string, full: string]; size: number }[];
  /** Who made it, painted on the wall. `strong` is how well it can be seen, up to 1. */
  maker: { x: number; y: number; size: number; strong: number };
}

/** How far the front of the new plates stands out from the wall. */
export const FACE = 0.05;

const [WIDE, TALL] = [SIZES.wide, SIZES.tall];

export const PANELS: Record<LayoutName, Panel> = {
  wide: {
    boards: [
      { area: [WIDE.plate[0], -4.785, 7.8, 0.72], screws: 2 },
      { area: [WIDE.tray[0], -4.785, 2.75, 0.72], screws: 2 },
    ],
    signs: [[-2.63, -4.785, 5.47, 0.42]],
    dials: [{ x: 0.985, y: -3.065, r: 0.35, label: [0.985, -3.805, 1.1, 0.25], face: WIDE.face }],
    save: { area: [WIDE.tray[0] - 0.56, -4.785, 0.87, 0.4], word: "SAVE", size: 0.18 },
    all: { area: [WIDE.tray[0] + 0.56, -4.785, 0.87, 0.4], word: "SAVE ALL", size: 0.13 },
    keys: [{ x: 0.36, y: -4.785, r: 0.095, words: ["FULL SCREEN", "CLOSE"], size: 0.125 }],
    maker: { x: WIDE.window[0], y: -5.43, size: 0.16, strong: 0.5 },
  },
  tall: {
    boards: [
      { area: [0, -5.5, 5.3, 0.8], screws: 2 },
      { area: [0, -16.82, 5.3, 1.5], screws: 4 },
      { area: [0, -18.26, 5.3, 0.8], screws: 2 },
    ],
    signs: [[-0.565, -5.5, 3.41, 0.46], [-0.565, -18.26, 3.41, 0.46]],
    dials: [
      { x: 1.68, y: -3.83, r: 0.33, label: [1.68, -4.52, 1.12, 0.25], face: TALL.face },
      { x: -1.72, y: -16.63, r: 0.33, label: [-1.72, -17.31, 1.12, 0.25], face: FACE },
    ],
    save: { area: [-0.2, -16.82, 1.46, 0.72], word: "SAVE", size: 0.26 },
    all: { area: [1.52, -16.82, 1.46, 0.72], word: "SAVE ALL", size: 0.2 },
    keys: [-5.5, -18.26].map((y) => ({ x: 1.42, y, r: 0.105, words: ["FULL", "CLOSE"], size: 0.14 })),
    maker: { x: 0, y: 5.13, size: 0.15, strong: 0.3 },
  },
};

/** On a page of its own the booth is as large as it gets, so nothing has to fill the screen, and the sign gets that room. */
export const panelFor = (layout: LayoutName, alone: boolean): Panel => {
  const panel = PANELS[layout];
  if (!alone) return panel;
  const middle = panel.boards[0].area[0];
  return { ...panel, keys: [], signs: panel.signs.map(([x, y, wide, high]) => [middle, y, wide + 2 * (middle - x), high]) };
};

/** Where a finger finds a part. Tiny parts are found from further away. */
export interface Spot {
  name: PartName;
  area: Area;
  /** Whether it is seen at this stop: the camera, 0, or the tray, 1. */
  stops: number[];
}

export const spotsOf = (layout: LayoutName, alone = false): Spot[] => {
  const { boards, signs, dials, save, all, keys, maker } = panelFor(layout, alone);
  const [x, y, r] = SIZES[layout].button;
  /** On large screens everything is seen all the time. */
  const at = (i: number) => (layout === "wide" ? [0, 1] : [i]);
  const high = boards[0].area[3];
  return [
    { name: "button", area: [x, y, 2.5 * r, 2.5 * r], stops: at(0) },
    ...dials.map(({ x, y, r, label }, i): Spot => {
      const [top, low] = [y + 1.5 * r, label[1] - label[3] / 2 - 0.05];
      return { name: "dial", area: [x, (top + low) / 2, 1.2, top - low], stops: at(i) };
    }),
    ...([["save", save], ["all", all]] as const).map(([name, { area: [x, y, wide, high] }]): Spot =>
      ({ name, area: [x, y, wide + 0.12, high + 0.3], stops: at(1) })),
    // On phones the sign leads to the other half of the machine, for whoever does not drag.
    ...(layout === "tall" ? signs : []).map(([x, y, wide], i): Spot => ({ name: "look", area: [x, y, wide, high], stops: at(i) })),
    ...keys.map(({ x, y, words, size }, i): Spot => {
      const wide = 0.3 + Math.max(...words.map((word) => word.length)) * size * 0.92;
      return { name: "key", area: [x - 0.18 + wide / 2, y, wide, high], stops: at(i) };
    }),
    // It leads to the portfolio, and there it is only a name.
    ...(alone ? [{ name: "maker" as const, area: [maker.x, maker.y - 0.02, maker.size * 13, 0.54] as Area, stops: at(0) }] : []),
  ];
};
