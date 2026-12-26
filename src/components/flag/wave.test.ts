import { describe, expect, it } from "vitest";
import { ROOM, shine, sway } from "./wave";

const times = Array.from({ length: 400 }, (_, i) => i / 20);
const places = Array.from({ length: 21 }, (_, i) => i / 20);

describe("wave", () => {
  it("holds the cloth still at the pole and moves it most at the free end", () => {
    const most = (along: number) => Math.max(...times.map((t) => Math.abs(sway(along, t))));
    expect(most(0)).toBe(0);
    expect(most(0.3)).toBeLessThan(most(1));
    expect(most(1)).toBeGreaterThan(4);
  });

  it("never leaves the picture, and never hides the colours", () => {
    for (const t of times)
      for (const along of places) {
        expect(sway(along, t)).toBeGreaterThan(-ROOM);
        expect(Math.abs(shine(along, t))).toBeLessThan(0.35);
      }
  });
});
