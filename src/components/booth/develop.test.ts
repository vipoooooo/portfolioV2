import { describe, expect, it } from "vitest";
import { develop, levelsFor, levelsOf, PLAIN, SOFT, type Levels } from "./develop";
import { FILMS } from "./films";

const counts = (from: number, to: number) => Array.from({ length: 64 }, (_, i) => (i >= from * 63 && i <= to * 63 ? 10 : 0));

describe("developing", () => {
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

  it("is gentle in colour, so that a face does not burn out", () => {
    const face = counts(0.3, 0.8);
    const seen = (levels: Levels) => (0.75 - levels[0]) / (levels[1] - levels[0]);
    const [mono, plain] = FILMS;
    const light = { hard: levelsOf(face), soft: levelsOf(face, SOFT) };
    expect(seen(levelsFor(mono, light))).toBeGreaterThan(seen(levelsFor(plain, light)) + 0.05);
    expect(light.soft[1] - light.soft[0]).toBeGreaterThanOrEqual(0.63);
  });

  const [mono, plain] = FILMS;
  /** A small picture of one colour. */
  const picture = (...light: number[]) => {
    const data = new Uint8ClampedArray(12 * 16 * 4).fill(255);
    for (let i = 0; i < data.length; i++) if (i % 4 < 3) data[i] = light[i % 4];
    return { width: 12, height: 16, data } as unknown as ImageData;
  };
  const mean = ({ data }: ImageData, k: number) => data.filter((_, i) => i % 4 === k).reduce((sum, v) => sum + v, 0) / (data.length / 4);

  it("gives every dot the colour of the film, also between the steps of its cube", () => {
    const still = { ...FILMS[3], grain: 0 };
    for (const light of [[201, 143, 118], [37, 90, 211], [255, 255, 255], [0, 0, 0]]) {
      const wish = still.from(light.map((v) => v / 255) as [number, number, number]);
      // The middle of it, away from the darker corners.
      const { data } = develop(picture(...light), still, PLAIN, 1);
      const at = (8 * 12 + 6) * 4;
      wish.forEach((v, k) => expect(Math.abs(data[at + k] - v * 255)).toBeLessThan(4));
    }
  });

  it("brings light into a dark picture, and keeps black and white grey", () => {
    const dim = () => picture(70, 60, 50);
    expect(mean(develop(dim(), plain, [0, 0.5], 1), 0)).toBeGreaterThan(mean(develop(dim(), plain, PLAIN, 1), 0) + 40);
    const { data } = develop(dim(), mono, PLAIN, 1);
    for (let i = 0; i < data.length; i += 4) expect([data[i], data[i + 2]]).toEqual([data[i + 1], data[i + 1]]);
  });
});
