import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { aimBlow, HEAD_HALF, poseAt, STRIKE_AT, SWING_END } from "./swing";

const eye = new Vector3(0, -0.1, -1);
const blow = (x: number, y: number) =>
  aimBlow(new Vector3(x, y, 0.15), new Vector3(0, 0, 1), eye);

describe("a swing of the hammer", () => {
  it("brings the face of the head to the spot, moving into it at full speed", () => {
    const { point, along } = blow(0.1, 0.45);
    const plan = blow(0.1, 0.45);
    const hit = poseAt(plan, STRIKE_AT);
    const face = hit.position.clone().addScaledVector(along, HEAD_HALF);
    expect(face.distanceTo(point)).toBeLessThan(0.002);
    expect(hit.velocity.dot(along)).toBeGreaterThan(7);
    expect(hit.velocity.dot(along)).toBeLessThan(10);
  });

  it("always goes into the surface, from the side that was pressed", () => {
    expect(blow(0.12, 0.45).along.x).toBeLessThan(0);
    expect(blow(-0.12, 0.45).along.x).toBeGreaterThan(0);
    for (const [x, y] of [[0.1, 0.5], [-0.1, 0.02], [0, 0.3]])
      expect(blow(x, y).along.z).toBeLessThan(-0.3);
  });

  it("comes down on things that lie on the floor, without going under it", () => {
    const plan = blow(0.2, 0.04);
    expect(plan.along.y).toBeLessThan(-0.5);
    for (let t = 0; t <= STRIKE_AT; t += 0.01) {
      const { position, turn } = poseAt(plan, t);
      const end = new Vector3(0, -0.3, 0).applyQuaternion(turn).add(position);
      expect(position.y).toBeGreaterThan(0);
      expect(end.y).toBeGreaterThan(0);
    }
  });

  it("comes down on the top of the head, so as not to push it over", () => {
    const { along } = blow(0.05, 0.54);
    expect(along.y).toBeLessThan(-0.6);
    expect(along.z).toBeLessThan(-0.3);
  });

  it("moves without jumps and ends", () => {
    const plan = blow(0.1, 0.45);
    let last = poseAt(plan, 0).position;
    for (let t = 0; t < SWING_END; t += 1 / 240) {
      const { position } = poseAt(plan, t);
      expect(position.distanceTo(last)).toBeLessThan(0.06);
      last = position;
    }
    expect(STRIKE_AT).toBeLessThan(0.35);
  });
});
