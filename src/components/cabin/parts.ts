import type { LayoutName } from "../booth/parts";
import sizes from "./sizes.json";

/**
 * Measures from the model, see `tools/photo-booth/cabin.py`. One is ten
 * centimetres, the front is at `z` 0 and the inside lies behind it.
 */
export interface Sizes {
  /** Half the width of the doorway, and of the room behind it. */
  door: number;
  side: number;
  top: number;
  jamb: number;
  floor: number;
  back: number;
  front: number;
  /** The upper screen: its middle, its width and its height. */
  live: number[];
  /** The lower one: its middle, width, height, and how far it leans back. */
  touch: number[];
  eye: number[];
  brow: number;
  tray: number[];
  deep: number;
  /** The display of the yellow box: its middle, width and height. */
  reader: number[];
  /** How bright the brightest spot is in each picture of the light. */
  light: Record<"panel" | "tubes" | "ring", number>;
}
export const SIZES: Record<LayoutName, Sizes> = sizes;

/** Photos that are taken, and how many of them get on the print. */
export const TAKES = 6;
export const KEEP = 4;
