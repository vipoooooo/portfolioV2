import { expect, it } from "vitest";
import { turningAt } from "./hall";

it("turns both machines as sides of one block, a quarter of the way round", () => {
  for (const way of [1, -1] as const) {
    expect(turningAt(0, way)[0]).toEqual({ angle: way * 0, back: 1 });
    expect(turningAt(1, way)[1].angle).toBeCloseTo(0);
    expect(turningAt(1, way)[0].angle).toBeCloseTo((way * Math.PI) / 2);
    for (const part of [0.1, 0.5, 0.8]) {
      const [leaving, coming] = turningAt(part, way);
      expect(Math.abs(leaving.angle - coming.angle)).toBeCloseTo(Math.PI / 2);
      expect(leaving.back).toBe(coming.back);
      expect(leaving.back).toBeGreaterThan(1);
    }
  }
});
