import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { layoutFor, SIZES } from "./parts";
import { LEAN, STRIP } from "./strip";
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

  it("has a button large enough for a thumb", () => {
    look(width, height, SPARE, 0, [0, 0]);
    const [x, y, r] = SIZES[layout].button;
    expect(at(x + r, y)[0] - at(x - r, y)[0]).toBeGreaterThanOrEqual(44);
  });
});

it("lets the leaning strip fit in the mouth of the tray", () => {
  const [cos, sin] = [Math.cos(LEAN), Math.abs(Math.sin(LEAN))];
  for (const { mouth } of Object.values(SIZES)) {
    expect(STRIP.width * cos + STRIP.length * sin).toBeLessThan(mouth[0]);
    expect(STRIP.length * cos + STRIP.width * sin).toBeLessThan(mouth[1]);
  }
});
