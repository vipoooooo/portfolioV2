import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { controlsHeight } from "./layout";
import { makeView } from "./view";
import { ROOM } from "./room";

const sizes = [[980, 580], [1240, 640], [700, 480], [335, 460], [300, 460]];
const seen = (width: number, height: number, x: number, y: number, z: number) =>
  new Vector3(x, y, z).project(makeView(width, height).camera);

describe("the view into the room", () => {
  it.each(sizes)("shows the whole statue and floor at %i by %i", (width, height) => {
    for (const x of [-0.2, 0.2])
      for (const y of [0, 0.6]) {
        const spot = seen(width, height, x, y, 0);
        expect(Math.abs(spot.x)).toBeLessThan(0.75);
        expect(Math.abs(spot.y)).toBeLessThan(0.9);
      }
    const front = seen(width, height, 0, 0, ROOM.front);
    // The floor ends just above the controls, so nothing lies behind them.
    const below = ((front.y + 1) / 2) * height;
    expect(below).toBeGreaterThanOrEqual(controlsHeight(width) - 1);
    expect(below).toBeLessThan(controlsHeight(width) + 10);
  });

  it.each(sizes)("puts the walls at the edges of the picture at %i by %i", (width, height) => {
    const { walls } = makeView(width, height);
    for (const z of [0, ROOM.front]) {
      const right = seen(width, height, walls.right - walls.spread * z, 0, z);
      expect(right.x).toBeGreaterThan(0.85);
      expect(right.x).toBeLessThan(1.01);
    }
    expect(walls.left).toBeCloseTo(walls.right);
  });

  it("drops the statue in from out of sight", () => {
    for (const [width, height] of sizes)
      expect(seen(width, height, 0, makeView(width, height).above, 0).y).toBeGreaterThan(1);
  });
});
