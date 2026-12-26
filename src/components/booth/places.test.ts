import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { PANELS, spotsOf } from "./places";
import { SIZES } from "./parts";
import { makeView } from "./view";

describe.each([
  ["tall", 343, 610, false],
  ["tall", 343, 610, true],
  ["tall", 390, 640, true],
  ["wide", 970, 585, false],
  ["wide", 1440, 900, true],
] as const)("the parts of the %s booth on %i by %i, alone: %s", (layout, width, height, alone) => {
  const { camera, look } = makeView(layout);
  const spots = spotsOf(layout, alone);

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
      if (layout === "tall") expect(Math.min(x1 - x0, (y1 - y0) * 1.5), name).toBeGreaterThanOrEqual(40);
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

it("has what belongs to each half of the machine on a phone", () => {
  const at = (stop: number, alone: boolean) =>
    new Set(spotsOf("tall", alone).filter(({ stops }) => stops.includes(stop)).map(({ name }) => name));
  expect(at(0, false)).toEqual(new Set(["button", "dial", "look"]));
  // A film is picked before the photos, so there is no dial at the tray.
  expect(at(1, false)).toEqual(new Set(["save", "look"]));
  // A page of its own leads to the portfolio.
  expect(at(0, true)).toEqual(new Set(["button", "dial", "look", "maker"]));
  expect(at(1, true)).toEqual(new Set(["save", "look"]));
});

it.each(["wide", "tall"] as const)("keeps every sign of the %s booth in the middle of a plate, between its screws", (layout) => {
  const { signs, boards } = PANELS[layout];
  for (const [x, y, wide] of signs) {
    const [middle, , long] = boards.find(({ area }) => area[1] === y)!.area;
    expect(x).toBe(middle);
    expect(wide / 2).toBeLessThan(long / 2 - 0.3);
  }
});

const PHONES = [[343, 610], [320, 568], [360, 800], [390, 664], [390, 844], [430, 932], [600, 1000]];
// On Play there is more room above it, for the arrow in the corner.
const ROOMS = PHONES.flatMap(([width, height]) => [26, 40].map((above) => [width, height, above]));
describe.each(ROOMS)("a phone of %i by %i, with %i above the machine", (width, height, above) => {
  const { camera, look } = makeView("tall");
  /** How far down the picture something is, from 0 to 1. */
  const at = (stop: number, y: number) => {
    look(width, height, { above, below: 26, aside: 16 }, stop, [0, 0]);
    return (1 - new Vector3(0, y, 0.05).project(camera).y) / 2;
  };
  const { signs } = PANELS.tall;

  it("only shows the camera or the tray, and never both", () => {
    const { sign, plate } = SIZES.tall;
    expect(at(0, sign[1] + sign[3] / 2)).toBeGreaterThan(1);
    expect(at(1, signs[0][1] - 0.4)).toBeLessThan(0);
    expect(at(1, plate[1] - plate[3] / 2)).toBeLessThan(0);
  });

  it.runIf(above === 40)("leaves the corner to the arrow", () => {
    const [, y, , high] = SIZES.tall.flashes[0];
    expect(at(0, y + high / 2) * height).toBeGreaterThanOrEqual(56);
  });

  it("has a sign at the same height at both stops, though both hang still", () => {
    expect(Math.abs(at(0, signs[0][1]) - at(1, signs[1][1]))).toBeLessThan(0.012);
  });
});

it("has the name of the maker right below the camera on large screens, and above it on phones", () => {
  const { wide, tall } = PANELS;
  expect(wide.maker.x).toBe(SIZES.wide.window[0]);
  expect(wide.maker.y).toBeLessThan(wide.boards[0].area[1]);
  const [x, y, , high] = SIZES.tall.flashes[0];
  expect(tall.maker.x).toBe(x);
  expect(tall.maker.y).toBeGreaterThan(y + high / 2);
  // Quieter there.
  expect(tall.maker.strong).toBeLessThan(wide.maker.strong);
});

it("has room for the new plates below the old ones", () => {
  for (const layout of ["wide", "tall"] as const) {
    const [, y, , high] = PANELS[layout].boards[0].area;
    const [, plate, , tall] = SIZES[layout].plate;
    expect(y + high / 2).toBeLessThan(plate - tall / 2);
  }
});
