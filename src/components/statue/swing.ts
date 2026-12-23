import { Matrix4, Quaternion, Vector3 } from "three";

/** From the middle of the hammer's head to the face that strikes, in metres. */
export const HEAD_HALF = 0.06;
/** From the head to the hand. */
const GRIP = 0.27;
/** How far it is swung back, in radians, and how far the hand moves with it. */
const BACK = 1.25;
const REACH = 0.13;
/** Lifting it back, and bringing it down. */
export const LIFT = 0.15;
const FALL = 0.12;
export const STRIKE_AT = LIFT + FALL;
/** The hand keeps going for a moment after the blow. */
export const SWING_END = STRIKE_AT + 0.05;

export interface BlowPlan {
  point: Vector3;
  /** The way the head travels when it strikes. */
  along: Vector3;
  /** From the head to the hand. */
  handle: Vector3;
}

/** Plans a blow on a point of a surface, as seen by someone in front of it. */
export const aimBlow = (point: Vector3, normal: Vector3, look: Vector3): BlowPlan => {
  // Things on the floor are hit from above, things higher up from the side.
  const low = 1 - Math.min(Math.max((point.y - 0.05) / 0.2, 0), 1);
  // The top of the head is hit from above too, or it would be pushed over.
  const high = Math.min(Math.max((point.y - 0.42) / 0.09, 0), 1);
  const side = point.x < 0 ? -1 : 1;
  const along = look
    .clone()
    .normalize()
    .addScaledVector(normal, -0.55)
    .multiply(new Vector3(1, 1, 1 - 0.5 * high))
    .add(new Vector3(-0.62 * side * (1 - low), -1.5 * low - 1.1 * high, 0))
    .normalize();
  const handle = new Vector3(
    (0.5 + 0.6 * low) * side,
    -0.6 * (1 - low) + 0.12 * low,
    0.8 - 0.4 * low
  );
  handle.addScaledVector(along, -handle.dot(along)).normalize();
  // Not even the end of the handle goes under the floor.
  for (let round = 0; round < 8; round++) {
    const lowest = point.y - along.y * HEAD_HALF + handle.y * 0.31;
    if (lowest > 0.02) break;
    handle.y += (0.02 - lowest) / 0.31 + 0.05;
    handle.addScaledVector(along, -handle.dot(along)).normalize();
  }
  return { point: point.clone(), along, handle };
};

/** Turns the model so that its face points along the blow. */
const turnFor = (along: Vector3, handle: Vector3) => {
  const up = handle.clone().negate();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(along, up, new Vector3().crossVectors(along, up))
  );
};

/** Where the hand wants the head to be, and how fast it wants it to go. */
export const poseAt = ({ point, along, handle }: BlowPlan, time: number) => {
  // Back share: 1 is fully swung back, 0 is at the moment of the blow.
  let back: number;
  let rate: number;
  if (time < LIFT) {
    const t = time / LIFT;
    back = 1 - (1 - t) ** 3;
    rate = (3 * (1 - t) ** 2) / LIFT;
  } else {
    const t = (time - LIFT) / FALL;
    back = 1 - t * t;
    rate = (-2 * t) / FALL;
  }
  const axis = new Vector3().crossVectors(handle, along).normalize();
  const swing = new Quaternion().setFromAxisAngle(axis, back * BACK);
  const arm = handle.clone().negate().multiplyScalar(GRIP).applyQuaternion(swing);
  const position = point
    .clone()
    .addScaledVector(along, -HEAD_HALF - back * REACH)
    .addScaledVector(handle, GRIP)
    .add(arm);
  const spin = axis.clone().multiplyScalar(rate * BACK);
  const velocity = new Vector3()
    .crossVectors(spin, arm)
    .addScaledVector(along, -rate * REACH);
  return { position, turn: swing.multiply(turnFor(along, handle)), velocity, spin };
};

/** The hammer held ready next to a point, head up. */
export const poised = (point: Vector3) => {
  const side = point.x < 0 ? -1 : 1;
  const along = new Vector3(-0.75 * side, -0.1, -0.65).normalize();
  const handle = new Vector3(0.35 * side, -0.85, 0.3);
  handle.addScaledVector(along, -handle.dot(along)).normalize();
  return { position: point.clone(), turn: turnFor(along, handle) };
};
