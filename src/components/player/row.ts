import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from "three";
import { SLEEVE, THICK, type Pose } from "./shelf";

/** How long the sleeves take to line up, and to go home again, in seconds. */
const OPENS = 0.8;
const CLOSES = 0.55;
/** Longer when a record is picked, so that the old one can join its sleeve. */
const PICKED = 1.25;
/** Each sleeve sets off this much later than the one closer to the middle. */
const AFTER = 0.09;
const LATEST = 0.27;
/** The ones beside it turn towards the middle, in radians, and stand back. */
const TURN = 0.44;
const BACK = 0.9;
/** How far a record looks out of the sleeve in the middle. */
export const PEEK = 0.62;

const UP = new Vector3(0, 1, 0);
const OUTWARDS = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/**
 * The row in a picture of this size, all in pixels: how large the cover in the
 * middle is, how far apart they stand, and how far down their middle is. The
 * page lays its own invisible row of buttons over it.
 */
export const rowFor = (width: number, height: number) => {
  const size = Math.round(Math.min(width * 0.64, height * 0.5));
  return { size, step: size + (width < 520 ? 30 : 56), middle: Math.round(height * 0.42) };
};

/** Where a sleeve stands in the row, `offset` places from the middle. */
export const rowPose = (camera: PerspectiveCamera, width: number, height: number, offset: number): Pose => {
  const { size, step, middle } = rowFor(width, height);
  const slope = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const unit = SLEEVE.size / size;
  const beside = MathUtils.clamp(offset, -1, 1);
  const position = new Vector3(
    offset * step * unit,
    (height / 2 - middle) * unit - SLEEVE.size / 2,
    -(height * unit) / (2 * slope) - Math.abs(beside) * BACK
  );
  return {
    position: camera.localToWorld(position),
    quaternion: camera.getWorldQuaternion(new Quaternion())
      .multiply(new Quaternion().setFromAxisAngle(UP, -beside * TURN)),
  };
};

/** Between its place in the crate and its place in the row: up first, then over. */
export const between = (home: Pose, row: Pose, way: number): Pose => {
  const t = ease(way);
  const up = UP.clone().applyQuaternion(home.quaternion);
  const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
  const over = home.position.clone().addScaledVector(up, SLEEVE.size * 0.95);
  return {
    position: home.position.clone().multiplyScalar(a).addScaledVector(over, b).addScaledVector(row.position, c),
    quaternion: home.quaternion.clone().slerp(row.quaternion, ease(MathUtils.clamp((way - 0.12) / 0.88, 0, 1))),
  };
};

/** A record that looks out of its sleeve, to the right. */
export const peekPose = ({ position, quaternion }: Pose, out: number): Pose => ({
  position: new Vector3(out, SLEEVE.size / 2, -THICK / 2).applyQuaternion(quaternion).add(position),
  quaternion: quaternion.clone().multiply(OUTWARDS),
});

/** The records side by side, to look through. */
export class Row {
  /** From 0, all in the crate, to 1, all lined up. */
  open = 0;
  to: 0 | 1 = 0;
  /** It closes because one of them is wanted. */
  picked = false;
  /** Which one is in the middle. Halfway between two of them it is a half. */
  place = 0;
  readonly peeks: number[];

  constructor(count: number) {
    this.peeks = Array.from({ length: count }, () => 0);
  }

  /** How far this sleeve has come, from 0 to 1. */
  way(i: number) {
    const late = Math.min(Math.abs(i - Math.round(this.place)) * AFTER, LATEST);
    return MathUtils.clamp((this.open - late) / (1 - LATEST), 0, 1);
  }
  /** How dark the room is. The light is back before the sleeves are. */
  get dark() {
    return this.picked ? MathUtils.clamp((this.open - 0.4) / 0.6, 0, 1) : this.open;
  }
  private peekOf(i: number) {
    return this.to && this.open > 0.9 && Math.abs(i - this.place) < 0.3 ? PEEK : 0;
  }
  get moving() {
    return this.open !== this.to || this.peeks.some((peek, i) => peek !== this.peekOf(i));
  }

  step(seconds: number) {
    this.open = this.to
      ? Math.min(this.open + seconds / OPENS, 1)
      : Math.max(this.open - seconds / (this.picked ? PICKED : CLOSES), 0);
    this.peeks.forEach((peek, i) => {
      const to = this.peekOf(i);
      const next = peek + (to - peek) * (1 - Math.exp(-11 * seconds));
      this.peeks[i] = Math.abs(next - to) < 0.004 ? to : next;
    });
  }
}
