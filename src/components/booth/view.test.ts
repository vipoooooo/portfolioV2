import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { layoutFor, SIZES } from "./parts";
import { makeView, stopsFor } from "./view";

const SPARE = { above: 16, below: 16, aside: 14 };

describe.each([
  [343, 610],
  [390, 640],
  [620, 460],
  [970, 585],
  [1400, 720],
])("a card of %i by %i", (width, height) => {
  const layout = layoutFor(width);
  const { camera, look } = makeView(layout);
  const at = (x: number, y: number) => {
    const point = new Vector3(x, y, 0).project(camera);
    return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
  };

  it.each([0, 1])("shows all that matters at stop %i, wherever the eye leans", (stop) => {
    const [left, low, right, high] = stopsFor(layout)[stop];
    for (const lean of [[0, 0], [1, 1], [-1, -1]]) {
      look(width, height, SPARE, stop, lean);
      const [x0, y0] = at(left, high);
      const [x1, y1] = at(right, low);
      expect(x0).toBeGreaterThanOrEqual(SPARE.aside - 0.5);
      expect(x1).toBeLessThanOrEqual(width - SPARE.aside + 0.5);
      expect(y0).toBeGreaterThanOrEqual(SPARE.above - 0.5);
      expect(y1).toBeLessThanOrEqual(height - SPARE.below + 0.5);
    }
  });

  it("shows the machine in just the same place when the canvas is larger than the card", () => {
    const corner = new Vector3(...SIZES[layout].button.slice(0, 2), 0.9);
    look(width, height, SPARE, 0, [0.4, -0.3]);
    const before = corner.clone().project(camera);
    const sides = { above: 30, right: 40, below: 50, left: 200 };
    look(width, height, SPARE, 0, [0.4, -0.3], sides);
    const after = corner.clone().project(camera);
    const [wide, high] = [width + sides.left + sides.right, height + sides.above + sides.below];
    expect(((after.x + 1) / 2) * wide - sides.left).toBeCloseTo(((before.x + 1) / 2) * width, 3);
    expect(((1 - after.y) / 2) * high - sides.above).toBeCloseTo(((1 - before.y) / 2) * height, 3);
  });

  it("has a button large enough for a thumb", () => {
    look(width, height, SPARE, 0, [0, 0]);
    const [x, y, r] = SIZES[layout].button;
    expect(at(x + r, y)[0] - at(x - r, y)[0]).toBeGreaterThanOrEqual(44);
  });
});
