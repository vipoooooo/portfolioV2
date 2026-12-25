import type { PerspectiveCamera } from "three";

/** How many times the height of the picture the eye stands away. */
const DEPTH = 2.3;

/** Room around what has to be seen, in pixels. */
export interface Spare {
  above: number;
  below: number;
  aside: number;
}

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
 * upright.
 */
export const aim = (camera: PerspectiveCamera, { x, y, wide, high }: Frame, [beside, over]: number[]) => {
  const far = high * DEPTH;
  camera.position.set(x + beside, y + over, far);
  const [near, end] = [far * 0.085, far * 3];
  const part = near / far;
  camera.projectionMatrix.makePerspective(
    (-wide / 2 - beside) * part, (wide / 2 - beside) * part, (high / 2 - over) * part, (-high / 2 - over) * part, near, end
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
};
