import sizes from "./sizes.json";

/** Phones get a booth of their own: the camera on top, the tray below it. */
export type LayoutName = "wide" | "tall";

/**
 * Measures from the model. One is ten centimetres, `x` runs along the wall and
 * `y` up. Boxes are the middle, then the width and the height.
 */
export interface Sizes {
  window: number[];
  /** The part of the window that is glass, and how far in it lies. */
  opening: number[];
  glass: number;
  flashes: number[][];
  plate: number[];
  /** How far the front of the plate stands out from the wall. */
  face: number;
  lamps: number[][];
  /** Its middle, and its radius. */
  button: number[];
  /** The steel plate above the tray. Phones have none. */
  sign: number[] | null;
  signFace: number;
  tray: number[];
  mouth: number[];
  deep: number;
  /** How far the floor of the tray rises towards its back. */
  slope: number;
  wall: number[];
}
export const SIZES: Record<LayoutName, Sizes> = sizes;

/** Narrower than this, in pixels, the button would be too small for a thumb. */
const ROOM = 620;
export const layoutFor = (width: number): LayoutName => (width < ROOM ? "tall" : "wide");

export const SHOTS = 4;
