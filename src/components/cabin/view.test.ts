import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { layoutFor } from "../booth/parts";
import { SIZES } from "./parts";
import { makeView } from "./view";

describe.each([[290, 418], [355, 660], [375, 812], [764, 685], [970, 585], [1920, 1080]])("a card of %i by %i", (width, height) => {
  const layout = layoutFor(width);
  const { touch, live, floor } = SIZES[layout];
  const spare = { above: 70, below: 70, aside: 14 };

  it("shows both screens whole while they are used", () => {
    const { camera, look } = makeView(layout);
    look(width, height, spare, 1, [0, 0]);
    const [slant, deep] = [(touch[4] / 2) * Math.cos(touch[5]), (touch[4] / 2) * Math.sin(-touch[5])];
    const corners = [-1, 1].flatMap((side) => [
      new Vector3((side * touch[3]) / 2, touch[1] - slant, touch[2] + deep),
      new Vector3((side * live[2]) / 2, live[1] + live[3] / 2, SIZES[layout].back),
    ]);
    for (const corner of corners) {
      const { x, y } = corner.project(camera);
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1);
    }
  });

  it("never looks below the floor", () => {
    const { y, high } = makeView(layout).look(width, height, spare, 0, [0, 0]);
    expect(y - high / 2).toBeGreaterThanOrEqual(floor - 0.001);
  });
});
