import type { PerspectiveCamera } from "three";

/** How many times the height of the picture the eye stands away. */
const DEPTH = 2.3;

/** Room around what has to be seen, in pixels. */
export interface Spare {
  above: number;
  below: number;
  aside: number;
}

/** What is left outside on each side of the picture, in pixels. */
export interface Sides {
  above: number;
  right: number;
  below: number;
  left: number;
}
export const NONE: Sides = { above: 0, right: 0, below: 0, left: 0 };

export type Box = [left: number, low: number, right: number, high: number];

/** What is seen of the wall: its middle, and how much of it. */
export interface Frame {
  x: number;
  y: number;
  wide: number;
  high: number;
}

/** The part of the wall that fits a picture of so many pixels. */
export const frameFor = (box: Box, width: number, height: number, { above, below, aside }: Spare): Frame => {
  const one = Math.max(
    (box[2] - box[0]) / Math.max(width - 2 * aside, 1),
    (box[3] - box[1]) / Math.max(height - above - below, 1)
  );
  return {
    x: (box[0] + box[2]) / 2,
    y: (box[1] + box[3]) / 2 + ((above - below) / 2) * one,
    wide: width * one,
    high: height * one,
  };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (from: Frame, to: Frame, t: number): Frame => ({
  x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), wide: mix(from.wide, to.wide, t), high: mix(from.high, to.high, t),
});

/**
 * Looks at the wall from straight ahead. The eye may stand beside the middle of
 * the picture; like a camera with a shifted lens, it keeps every upright line
 * upright. The canvas may show more on some `sides`, in the units of the wall;
 * the eye stays where it is, so nothing in the picture changes by that.
 */
export const aim = (camera: PerspectiveCamera, { x, y, wide, high }: Frame, [beside, over]: number[], { above, right, below, left }: Sides = NONE) => {
  const far = high * DEPTH;
  camera.position.set(x + beside, y + over, far);
  const [near, end] = [far * 0.085, far * 3];
  const part = near / far;
  camera.projectionMatrix.makePerspective(
    (-wide / 2 - left - beside) * part, (wide / 2 + right - beside) * part, (high / 2 + above - over) * part, (-high / 2 - below - over) * part, near, end
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
};
