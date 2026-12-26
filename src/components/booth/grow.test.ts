import { describe, expect, it } from "vitest";
import { step } from "./grow";

const FRAME = 1 / 60;
const run = (from: { at: number; speed: number }, to: number, frames: number) => {
  const path = [from];
  for (let i = 0; i < frames; i++) path.push(step(path[i], to, FRAME));
  return path;
};

describe("the way to the full screen", () => {
  it("only ever goes forward, never past the end, and gets there within a second", () => {
    const path = run({ at: 0, speed: 0 }, 1, 60).map(({ at }) => at);
    path.slice(1).forEach((at, i) => expect(at).toBeGreaterThanOrEqual(path[i]));
    expect(path[30]).toBeGreaterThan(0.97);
    expect(path.at(-1)).toBe(1);
  });

  it("does not leap after a hold-up", () => {
    expect(step({ at: 0, speed: 0 }, 1, 0.5).at).toBeLessThan(0.1);
  });

  it("turns around half-way without a jump", () => {
    const half = run({ at: 0, speed: 0 }, 1, 8).at(-1)!;
    const back = step(half, 0, FRAME);
    expect(Math.abs(back.at - half.at)).toBeLessThan(0.1);
    expect(run(half, 0, 70).at(-1)!.at).toBe(0);
  });
});
