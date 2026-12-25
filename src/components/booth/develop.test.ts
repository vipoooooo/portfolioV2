import { describe, expect, it } from "vitest";
import { levelsOf, toneOf } from "./develop";

const counts = (from: number, to: number) => Array.from({ length: 64 }, (_, i) => (i >= from * 63 && i <= to * 63 ? 10 : 0));

describe("developing", () => {
  it("keeps black dark and white bright, and more contrast in between", () => {
    expect(toneOf(0)).toBeLessThan(0.05);
    expect(toneOf(1)).toBeGreaterThan(0.95);
    expect(toneOf(0.75) - toneOf(0.35)).toBeGreaterThan(0.4);
    for (let i = 0; i < 20; i++) expect(toneOf((i + 1) / 20)).toBeGreaterThan(toneOf(i / 20));
  });

  it("finds the light in a dim room and in a bright one", () => {
    const [dark, bright] = levelsOf(counts(0.05, 0.5));
    expect(dark).toBeLessThan(0.1);
    expect(bright).toBeLessThan(0.52);
    expect(levelsOf(counts(0.5, 1))[0]).toBeGreaterThan(0.45);
  });

  it("does not turn a grey wall into noise", () => {
    for (const at of [0, 0.3, 0.98]) {
      const [dark, bright] = levelsOf(counts(at, at + 0.02));
      expect(bright - dark).toBeGreaterThan(0.4);
      expect(dark).toBeGreaterThanOrEqual(0);
    }
    expect(levelsOf(new Array(64).fill(0))).toEqual([0, 1]);
  });
});
