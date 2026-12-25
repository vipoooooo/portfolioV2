import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Row, rowPose } from "./row";
import { rowFor } from "./rowSize";
import { SLEEVE } from "./shelf";
import { makeView } from "./view";

describe("the row of records", () => {
  it.each([[335, 600], [430, 700], [972, 544], [1130, 720]])(
    "puts the covers right under the page's own buttons, at %i by %i", (width, height) => {
      const { camera } = makeView(width, height, 100, 78);
      const { size, step, middle } = rowFor(width, height);
      const onPicture = (offset: number, x: number, y: number) => {
        const { position, quaternion } = rowPose(camera, width, height, offset);
        const at = new Vector3(x, y, 0).applyQuaternion(quaternion).add(position).project(camera);
        return [((at.x + 1) / 2) * width, ((1 - at.y) / 2) * height];
      };
      const [left, top] = onPicture(0, -SLEEVE.size / 2, SLEEVE.size);
      expect(left).toBeCloseTo(width / 2 - size / 2, 0);
      expect(top).toBeCloseTo(middle - size / 2, 0);
      const [next] = onPicture(1, 0, SLEEVE.size / 2);
      expect(Math.abs(next - (width / 2 + step))).toBeLessThan(size * 0.12);
      // There is room for the name and a button below.
      expect(height - (middle + size / 2)).toBeGreaterThan(150);
    });

  it("opens from the middle outwards, and closes the same way back", () => {
    const row = new Row(5);
    row.place = 2;
    row.to = 1;
    row.step(0.2);
    expect(row.way(2)).toBeGreaterThan(row.way(1));
    expect(row.way(1)).toBeGreaterThan(row.way(0));
    for (let i = 0; i < 90; i++) row.step(1 / 60);
    expect(row.moving).toBe(false);
    expect([0, 1, 2, 3, 4].map((i) => row.way(i))).toEqual([1, 1, 1, 1, 1]);
    expect(row.peeks.map((peek) => peek > 0)).toEqual([false, false, true, false, false]);
    row.to = 0;
    for (let i = 0; i < 90; i++) row.step(1 / 60);
    expect([row.moving, row.open, ...row.peeks]).toEqual([false, 0, 0, 0, 0, 0, 0]);
  });
});
