import { Plane, Vector3, type PerspectiveCamera } from "three";

/** How many times the height of the picture the eye stands away. */
export const DEPTH = 2.3;

/** Room around what has to be seen, in pixels. */
export interface Spare {
  above: number;
  below: number;
  aside: number;
}

export type Box = [left: number, low: number, right: number, high: number];

/** What is seen of the front of a machine: its middle, and how much of it. */
export interface Frame {
  x: number;
  y: number;
  wide: number;
  high: number;
}

/** The part of the front that fits a picture of so many pixels. */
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

/** A machine that turns, like a block on a turntable. */
export interface Turned {
  /** How far, in radians; to the right is more than 0. */
  angle: number;
  /** How much further away the eye is: 1 is not at all. */
  back: number;
  /** The front of the block, which was the whole picture before it turned. */
  front: Frame;
}

/**
 * Looks at a machine from straight ahead. The eye may stand beside the middle
 * of the picture; like a camera with a shifted lens, it keeps every upright
 * line upright. A machine that turns stays where it is, and the eye goes round.
 */
export const aim = (camera: PerspectiveCamera, frame: Frame, [beside, over]: number[], turned: Turned | null = null) => {
  const back = turned?.back ?? 1;
  const [wide, high] = [frame.wide * back, frame.high * back];
  const far = high * DEPTH;
  const angle = -(turned?.angle ?? 0);
  // Around the upright line through the middle of the block.
  const axis = turned ? { x: turned.front.x, z: -turned.front.wide / 2 } : { x: 0, z: 0 };
  const [x, z] = [frame.x + beside - axis.x, far - axis.z];
  camera.position.set(
    axis.x + x * Math.cos(angle) + z * Math.sin(angle), frame.y + over, axis.z + z * Math.cos(angle) - x * Math.sin(angle)
  );
  camera.rotation.set(0, angle, 0);
  const [near, end] = [far * 0.085, far * 3];
  const part = near / far;
  camera.projectionMatrix.makePerspective(
    (-wide / 2 - beside) * part, (wide / 2 - beside) * part, (high / 2 - over) * part, (-high / 2 - over) * part, near, end
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
};

/** Cuts off what is not on the front of the block. */
export const edgesOf = ({ x, y, wide, high }: Frame) => [
  new Plane(new Vector3(1, 0, 0), wide / 2 - x),
  new Plane(new Vector3(-1, 0, 0), wide / 2 + x),
  new Plane(new Vector3(0, 1, 0), high / 2 - y),
  new Plane(new Vector3(0, -1, 0), high / 2 + y),
];
