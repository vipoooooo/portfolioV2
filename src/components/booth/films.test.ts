import { describe, expect, it } from "vitest";
import { cubeOf, FILMS, FIRST, SIDE, toneOf } from "./films";

const light = ([r, g, b]: number[]) => r * 0.3 + g * 0.59 + b * 0.11;

describe("the films", () => {
  it("keep black dark and white bright in black and white, and more contrast in between", () => {
    expect(toneOf(0)).toBeLessThan(0.05);
    expect(toneOf(1)).toBeGreaterThan(0.95);
    expect(toneOf(0.75) - toneOf(0.35)).toBeGreaterThan(0.4);
    for (let i = 0; i < 20; i++) expect(toneOf((i + 1) / 20)).toBeGreaterThan(toneOf(i / 20));
  });

  it("begin in colour", () => {
    const [r, , b] = FILMS[FIRST].from([0.8, 0.5, 0.3]);
    expect(r - b).toBeGreaterThan(0.2);
  });

  it.each(FILMS)("$name gets brighter with the light, without a jump", ({ from }) => {
    let last = light(from([0, 0, 0]));
    for (let i = 1; i <= 40; i++) {
      const now = light(from([i / 40, i / 40, i / 40]));
      expect(now).toBeGreaterThan(last - 1e-9);
      expect(now - last).toBeLessThan(0.1);
      last = now;
    }
  });

  it.each(FILMS)("$name keeps skin the colour of skin, and fits on its label", ({ id, name, text, from }) => {
    for (const skin of [[0.95, 0.78, 0.68], [0.78, 0.56, 0.45], [0.42, 0.27, 0.2]]) {
      const [r, g, b] = from(skin as [number, number, number]);
      for (const part of [r, g, b]) expect(part >= 0 && part <= 1).toBe(true);
      if (id === "mono") expect([g, b]).toEqual([r, r]);
      else expect(r > g && g > b).toBe(true);
    }
    expect(name.length).toBeLessThanOrEqual(6);
    expect(text.length).toBeLessThanOrEqual(23);
  });

  it("are worked out once as a cube, from black to white", () => {
    const cube = cubeOf(FILMS[1]);
    expect(cube).toHaveLength(SIDE ** 3 * 4);
    expect(cubeOf(FILMS[1])).toBe(cube);
    const [first, last] = [cube.slice(0, 3), cube.slice(-4, -1)];
    expect(Math.max(...first)).toBeLessThan(12);
    expect(Math.min(...last)).toBeGreaterThan(243);
  });
});
