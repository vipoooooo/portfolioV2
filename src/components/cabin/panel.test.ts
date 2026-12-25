import { describe, expect, it } from "vitest";
import { FIRST, filmOf, FILMS, FRAMES, PRINTS, type Film } from "./design";
import { DOTS, heightOf, keysOf, PAGES, type Page, type Panel } from "./panel";

const panel = (more: Partial<Panel>): Panel => ({
  phase: "styling", taken: 6, picks: [], printed: 0, page: "shape", design: FIRST, photos: [], films: {}, held: null, ...more,
});

describe.each(["wide", "tall"] as const)("the touch screen, %s", (layout) => {
  const moments: Partial<Panel>[] = [
    { phase: "idle" }, { phase: "posing" }, { phase: "picking" }, ...Object.keys(PAGES).map((page) => ({ page: page as Page })),
  ];
  it.each(moments)("has keys that are on it and apart from each other: %o", (moment) => {
    const keys = keysOf(layout, panel(moment));
    expect(keys.length).toBeGreaterThan(0);
    keys.forEach(({ box: a }, i) => {
      expect(Math.min(a.x, a.y)).toBeGreaterThanOrEqual(0);
      expect(a.x + a.width).toBeLessThanOrEqual(DOTS);
      expect(a.y + a.height).toBeLessThanOrEqual(heightOf(layout));
      for (const { box: b } of keys.slice(i + 1))
        expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y + 0.01 || b.y + b.height <= a.y + 0.01).toBe(true);
    });
  });

  it("goes on only with four photos, and then takes no fifth", () => {
    const off = (picks: number[], id: string) => keysOf(layout, panel({ phase: "picking", picks })).find((key) => key.id === id)?.off;
    expect(off([0, 1, 2], "next")).toBe(true);
    expect(off([0, 1, 2, 3], "next")).toBe(false);
    expect(off([0, 1, 2, 3], "photo:4")).toBe(true);
    expect(off([0, 1, 2, 3], "photo:3")).toBeFalsy();
  });
});

describe("prints", () => {
  it("keep every photo on the paper, above the foot", () => {
    for (const { width, height, spots, foot } of Object.values(PRINTS)) {
      expect(spots).toHaveLength(4);
      for (const spot of spots) {
        expect(spot.x + spot.width).toBeLessThan(width);
        expect(spot.y + spot.height).toBeLessThanOrEqual(height - foot + 0.01);
      }
    }
  });
  it("stay readable in every frame colour", () => {
    const light = (colour: string) => [0.2126, 0.7152, 0.0722].reduce((sum, part, i) => {
      const v = parseInt(colour.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
      return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
    for (const { paper, ink } of Object.values(FRAMES)) {
      const [low, high] = [light(paper), light(ink)].sort((a, b) => a - b);
      expect((high + 0.05) / (low + 0.05)).toBeGreaterThan(4);
    }
  });
  it("come out within range in every film, and mono without colour", () => {
    for (const film of Object.keys(FILMS) as Film[])
      for (const dot of [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0.7, 0.5, 0.4]])
        for (const part of filmOf(film, dot[0], dot[1], dot[2])) expect(part >= 0 && part <= 1).toBe(true);
    const [r, g] = filmOf("mono", 1, 0.2, 0);
    expect(r).toBe(g);
  });
});
