import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { PANELS, spotsOf } from "./places";
import { SIZES } from "./parts";
import { makeView } from "./view";

describe.each([
  ["tall", 343, 610, 1],
  ["tall", 390, 640, 1],
  ["wide", 970, 585, 0],
  ["wide", 1440, 900, 0],
] as const)("the parts of the %s booth on %i by %i", (layout, width, height, fingers) => {
  const { camera, look } = makeView(layout);
  const spots = spotsOf(layout);

  it.each([0, 1])("are in the picture at stop %i, and large enough", (stop) => {
    look(width, height, { above: 26, below: 26, aside: 16 }, stop, [0, 0]);
    const at = (x: number, y: number) => {
      const point = new Vector3(x, y, 0.05).project(camera);
      return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
    };
    for (const { name, area: [x, y, wide, high], stops } of spots) {
      if (!stops.includes(stop)) continue;
      const [[x0, y0], [x1, y1]] = [at(x - wide / 2, y + high / 2), at(x + wide / 2, y - high / 2)];
      expect(x0, name).toBeGreaterThanOrEqual(0);
      expect(x1, name).toBeLessThanOrEqual(width);
      expect(y0, name).toBeGreaterThanOrEqual(0);
      expect(y1, name).toBeLessThanOrEqual(height);
      // A thumb needs more room than a mouse.
      if (fingers) expect(Math.min(x1 - x0, (y1 - y0) * 1.5), name).toBeGreaterThanOrEqual(40);
    }
  });

  it("never lie over each other", () => {
    for (const one of spots)
      for (const two of spots) {
        if (one === two) continue;
        const [a, b] = [one.area, two.area];
        const apart = Math.abs(a[0] - b[0]) >= (a[2] + b[2]) / 2 || Math.abs(a[1] - b[1]) >= (a[3] + b[3]) / 2;
        expect(apart, `${one.name} and ${two.name}`).toBe(true);
      }
  });
});

it("lets everyone do everything at both stops of a phone", () => {
  const spots = spotsOf("tall");
  const at = (stop: number) => new Set(spots.filter(({ stops }) => stops.includes(stop)).map(({ name }) => name));
  expect(at(0)).toEqual(new Set(["button", "dial", "stop", "key", "badge"]));
  expect(at(1)).toEqual(new Set(["button", "dial", "save", "key", "badge"]));
});

it("has room for the new plates below the old ones", () => {
  for (const layout of ["wide", "tall"] as const) {
    const [, y, , high] = PANELS[layout].boards[0].area;
    const [, plate, , tall] = SIZES[layout].plate;
    expect(y + high / 2).toBeLessThan(plate - tall / 2);
  }
});
