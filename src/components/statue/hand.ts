import type { RigidBody } from "@dimforge/rapier3d-compat";
import { Matrix3, Quaternion, Vector3 } from "three";

/** How a hand pulls: a soft spring with a limited, but strong, arm. */
const HZ = 3.2;
const DAMPING = 0.85;
/** Times the weight of what it holds, and the least it can do, in newtons. */
const LIFT = 4.2;
const LEAST = 45;
const GRAVITY = 9.81;

export const read = ({ x, y, z }: { x: number; y: number; z: number }) =>
  new Vector3(x, y, z);

export const turnOf = (body: RigidBody) => {
  const { x, y, z, w } = body.rotation();
  return new Quaternion(x, y, z, w);
};

/** From a point in the room to the same point on the body as it was made. */
export const toBody = (body: RigidBody, point: Vector3) =>
  point
    .clone()
    .sub(read(body.translation()))
    .applyQuaternion(turnOf(body).invert());

export const toRoom = (body: RigidBody, point: Vector3) =>
  point.clone().applyQuaternion(turnOf(body)).add(read(body.translation()));

/** Pulls the held point of a body towards the target for one step. */
export const pull = (
  body: RigidBody,
  held: Vector3,
  target: Vector3,
  seconds: number
) => {
  const mass = body.mass();
  const point = toRoom(body, held);
  const arm = point.clone().sub(read(body.worldCom()));
  const omega = 2 * Math.PI * HZ;
  const stiffness = mass * omega * omega;
  const damping = 2 * mass * DAMPING * omega;
  const soft = 1 / (seconds * (damping + seconds * stiffness));

  // The mass felt at the held point, in every direction at once.
  const i = body.effectiveWorldInvInertia();
  const inverse = new Matrix3().set(
    i.m11, i.m12, i.m13, i.m12, i.m22, i.m23, i.m13, i.m23, i.m33
  );
  const cross = new Matrix3().set(
    0, -arm.z, arm.y, arm.z, 0, -arm.x, -arm.y, arm.x, 0
  );
  const turning = cross.clone().multiply(inverse).multiply(cross);
  const felt = new Matrix3().identity().multiplyScalar(1 / mass + soft);
  felt.elements.forEach((value, at) => {
    felt.elements[at] = value - turning.elements[at];
  });
  const impulse = read(body.velocityAtPoint(point))
    .addScaledVector(point.clone().sub(target), seconds * stiffness * soft)
    .negate()
    .applyMatrix3(felt.invert())
    .clampLength(0, Math.max(LIFT * mass * GRAVITY, LEAST) * seconds);
  body.applyImpulseAtPoint(impulse, point, true);
};

/** Speeds a body up towards a speed and a spin, no harder than it may. */
export const steer = (
  body: RigidBody,
  velocity: Vector3,
  spin: Vector3,
  most: { push: number; twist: number }
) => {
  const now = read(body.linvel());
  const turning = read(body.angvel());
  body.setLinvel(now.add(velocity.clone().sub(now).clampLength(0, most.push)), true);
  body.setAngvel(turning.add(spin.clone().sub(turning).clampLength(0, most.twist)), true);
};
