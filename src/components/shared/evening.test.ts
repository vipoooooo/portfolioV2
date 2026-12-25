import { describe, expect, it } from "vitest";
import { Evening, FALL, WAIT, WARM } from "./evening";

const run = (evening: Evening, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 100); i++) evening.step(0.01);
};

describe("Evening", () => {
  it("starts as it is, without a show", () => {
    expect(new Evening(true)).toMatchObject({ dark: 1, lamp: 1, resting: true });
    expect(new Evening(false)).toMatchObject({ dark: 0, lamp: 0, resting: true });
  });

  it("turns the room dark first, and then the lamp on", () => {
    const evening = new Evening(false);
    evening.turn(true);
    run(evening, WAIT);
    expect(evening.dark).toBeGreaterThan(0.95);
    expect(evening.lamp).toBeLessThan(0.05);
    run(evening, WARM + 0.05);
    expect(evening).toMatchObject({ dark: 1, lamp: 1, resting: true });
  });

  it("is day again at once, from wherever it was", () => {
    const evening = new Evening(false);
    evening.turn(true);
    run(evening, 0.1);
    const { dark } = evening;
    evening.turn(false);
    evening.step(0.001);
    expect(evening.dark).toBeCloseTo(dark, 1);
    run(evening, FALL + 0.05);
    expect(evening).toMatchObject({ dark: 0, lamp: 0, resting: true });
  });

  it("changes in one go for people who asked for less motion", () => {
    const evening = new Evening(false, true);
    evening.turn(true);
    expect(evening).toMatchObject({ dark: 1, lamp: 1, resting: true });
  });
});
