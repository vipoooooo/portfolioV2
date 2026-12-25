import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CARD, fieldAt, inRoom, onCard, PLACES, UNIT } from "./sizes";
import { layout, makeView } from "./view";

const SIZES: [string, number, number][] = [
  ["a small phone", 300, 420], ["a phone", 355, 664], ["a tablet", 700, 560], ["a laptop", 970, 585], ["a large screen", 1700, 720],
];
const hanging = { at: new Vector3(), turn: new Quaternion() };
const onScreen = (view: ReturnType<typeof makeView>, point: Vector3, [width, height]: number[]) => {
  const at = point.clone().project(view.camera);
  return [((at.x + 1) / 2) * width, ((1 - at.y) / 2) * height];
};

describe("the picture", () => {
  it.each(SIZES)("has room for the whole card on %s, hanging and held", (_name, width, height) => {
    const { hang, show } = layout(width, height);
    for (const { x, y, unit } of [hang, show]) {
      const [wide, tall] = [(CARD.width / UNIT) * unit, (CARD.height / UNIT) * unit];
      expect(x - wide / 2).toBeGreaterThan(8);
      expect(x + wide / 2).toBeLessThan(width - 8);
      expect(y - tall / 2).toBeGreaterThan(20);
      expect(y + tall / 2).toBeLessThan(height - 20);
    }
    expect(show.unit).toBeGreaterThan(hang.unit);
  });

  it.each(SIZES)("knows where things are on %s", (_name, width, height) => {
    const view = makeView(width, height);
    const { hang } = layout(width, height);
    const [x, y] = onScreen(view, new Vector3(), [width, height]);
    expect(x).toBeCloseTo(hang.x, 1);
    expect(y).toBeCloseTo(hang.y, 1);
    // The box for typing lies right over the line on the card.
    const box = view.boxOf(PLACES.name);
    const [left, top] = inRoom(PLACES.name.x, PLACES.name.y);
    const corner = onScreen(view, new Vector3(left, top, 0).add(view.place), [width, height]);
    expect(corner[0]).toBeCloseTo(box.x, 1);
    expect(corner[1]).toBeCloseTo(box.y, 1);
  });
});

describe("the pointer", () => {
  const view = makeView(970, 585);
  const { hang } = layout(970, 585);

  it("finds the spot on the card, also when it is turned", () => {
    const hit = view.hit(hang.x + hang.unit, hang.y - 2 * hang.unit, hanging);
    const [x, y] = hit!.dots!;
    expect(x).toBeCloseTo(CARD.width / 2 + UNIT, 1);
    expect(y).toBeCloseTo(CARD.height / 2 - 2 * UNIT, 1);
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
    const [, down] = view.hit(hang.x + hang.unit, hang.y, { at: new Vector3(), turn })!.dots!;
    expect(down).toBeCloseTo(CARD.height / 2 + UNIT, 1);
  });

  it("finds the strap, the back, and nothing beside them", () => {
    expect(view.hit(hang.x, hang.y - 4.4 * hang.unit, hanging)).toMatchObject({ dots: null });
    const behind = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
    expect(view.hit(hang.x, hang.y, { at: new Vector3(), turn: behind })).toMatchObject({ dots: null });
    expect(view.hit(hang.x + 3 * hang.unit, hang.y, hanging)).toBeNull();
  });
});

it("knows the parts of the card", () => {
  expect(fieldAt(60, 205)).toBe("name");
  expect(fieldAt(200, 350)).toBe("sign");
  expect(fieldAt(200, 600)).toBe("photo");
  expect(fieldAt(200, 100)).toBeNull();
  expect(onCard(...inRoom(30, 40)).map(Math.round)).toEqual([30, 40]);
});
