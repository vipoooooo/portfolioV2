import type { CapShape } from "./cap";
import { boxOf, SIZES, type Design, type KnobName } from "./design";
import panels from "./panels.json";

/** Phones get a machine of their own, with the controls below the button. */
export type LayoutName = "wide" | "tall";

/** Measures from the model. One is ten centimetres; `y` goes to the back. */
export interface Panel {
  size: number[];
  top: number;
  /** Its middle, its size, and how deep it is. */
  well: number[];
  keys: number[][];
  key: number[];
  screen: number[];
  slot: number[];
  knobs: Record<KnobName, number[]>;
  knob: number[];
  floor: number[];
}
export const PANELS: Record<LayoutName, Panel> = panels;

/** Narrower than this, in pixels, the parts would be too small for a thumb. */
const ROOM = 540;
export const layoutFor = (width: number): LayoutName => (width < ROOM ? "tall" : "wide");

/** One pixel of the finished button, on the machine. */
export const PIXEL = 0.0166;
/** How wide "Press me" is, for letters of one pixel. */
export const WORDS_WIDE = 4.4;

/** How far the button reaches below the floor it stands on. */
export const BELOW = 0.14;
/** How far it goes down. */
export const TRAVEL = 0.17;
const HIGH = 0.31;

/** The shape of the button on the machine. */
export const capOf = (design: Design): CapShape => {
  const { height, radius, aside, words } = boxOf(design);
  const depth = height * PIXEL;
  const corner = Math.max(radius * PIXEL, 0.045);
  return {
    width: (words * WORDS_WIDE + 2 * aside) * PIXEL,
    depth,
    radius: corner,
    height: HIGH + BELOW,
    soft: Math.min(0.07, corner * 0.8),
    dome: 0.014 * (height / SIZES[1]),
  };
};

/** How far a knob turns from its middle to either end, in radians. */
const SWEEP = (135 * Math.PI) / 180;
/** Which way a knob points, clockwise from the back. */
export const pointsTo = (part: number) => (part * 2 - 1) * SWEEP;
