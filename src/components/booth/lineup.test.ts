import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { between, Lineup, placeInRow } from "./lineup";
import { lineupFor } from "./lineupSize";
import { layoutFor } from "./parts";
import { STRIP } from "./strip";
import { makeView } from "./view";

const rest = (lineup: Lineup) => {
  for (let i = 0; i < 200 && !lineup.resting; i++) lineup.step(1 / 60);
  expect(lineup.resting).toBe(true);
};

describe.each([[343, 610], [320, 568], [390, 664], [390, 844], [970, 585], [1440, 900]])("a picture of %i by %i", (width, height) => {
  it.each([1, 2, 3])("has room for %i strips, the way out and the button", (count) => {
    const { width: wide, height: high, step, middle } = lineupFor(width, height, count);
    expect(high / wide).toBeCloseTo(STRIP.length / STRIP.width);
    expect((count - 1) * step + wide).toBeLessThanOrEqual(width - 32);
    expect(middle - high / 2).toBeGreaterThanOrEqual(width < 620 ? 60 : 30);
    expect(middle + high / 2).toBeLessThanOrEqual(height - 120);
    // Two thumbs do not hit the same one.
    expect(step).toBeGreaterThanOrEqual(60);
  });

  it("has them exactly where the page lays its buttons", () => {
    const { camera, look } = makeView(layoutFor(width));
    const frame = look(width, height, { above: 26, below: 26, aside: 16 }, 1, [0.4, -0.3]);
    const { width: wide, height: high, step, middle } = lineupFor(width, height, 2);
    const at = placeInRow(camera, frame, width, height, 2, 0.5);
    const corner = at.clone().add(new Vector3(STRIP.width / 2, STRIP.length / 2, 0)).project(camera);
    expect(((corner.x + 1) / 2) * width).toBeCloseTo(width / 2 + step / 2 + wide / 2, 0);
    expect(((1 - corner.y) / 2) * height).toBeCloseTo(middle - high / 2, 0);
  });
});

it("chooses all of them at first, and dims those that are left out", () => {
  const lineup = new Lineup();
  expect(lineup.at(2)).toBeNull();
  lineup.show([2, 0]);
  rest(lineup);
  expect([...lineup.chosen]).toEqual([2, 0]);
  expect(lineup.at(2)).toEqual({ way: 1, bright: 1, place: -0.5 });
  lineup.toggle(2);
  rest(lineup);
  expect([...lineup.chosen]).toEqual([0]);
  expect(lineup.at(2)!.bright).toBeLessThan(0.5);
  expect(lineup.at(0)!.bright).toBe(1);
  lineup.toggle(2);
  expect(lineup.chosen.size).toBe(2);
  lineup.close();
  rest(lineup);
  expect(lineup.at(0)).toBeNull();
  // Nothing can be left out any more on the way home.
  lineup.toggle(0);
  expect(lineup.chosen.size).toBe(2);
});

it("takes them out of the tray towards us before they come up", () => {
  const [home, row] = [new Vector3(0, -12, -0.5), new Vector3(1, -9, 5)];
  expect(between(home, row, 0)).toEqual(home);
  expect(between(home, row, 1).distanceTo(row)).toBeLessThan(1e-9);
  const early = between(home, row, 0.35);
  expect(early.z - home.z).toBeGreaterThan(early.y - home.y);
});

it("is simply there for people who asked for less motion", () => {
  const lineup = new Lineup(true);
  lineup.show([0, 1, 2]);
  lineup.step(1 / 60);
  expect(lineup.resting).toBe(true);
  expect(lineup.dark).toBe(1);
});
