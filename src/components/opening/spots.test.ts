import { describe, expect, it } from "vitest";
import { between, edgesOf, spotsIn } from "./spots";

const SCREENS = [
  { size: [1440, 900], place: { x: 860, y: 0, width: 420, height: 800 }, free: { top: 0, bottom: 0 } },
  { size: [1024, 700], place: { x: 640, y: 0, width: 330, height: 620 }, free: { top: 0, bottom: 0 } },
  { size: [375, 640], place: { x: 20, y: 160, width: 335, height: 390 }, free: { top: 74, bottom: 84 } },
  { size: [320, 520], place: { x: 20, y: 150, width: 280, height: 280 }, free: { top: 74, bottom: 84 } },
] as const;

it("comes forward even where there is no room for it", () => {
  const { hang, show } = spotsIn([667, 375], { x: 400, y: 74, width: 220, height: 290 }, { top: 74, bottom: 78 });
  expect(show.unit).toBeGreaterThan(hang.unit);
});

describe.each(SCREENS)("the card in a window of $size", ({ size, place, free }) => {
  const [width, height] = size;
  const { hang, show, close } = spotsIn([width, height], place, free);

  it("hangs in the room that the page left for it", () => {
    const card = edgesOf(hang);
    expect(card.x).toBeGreaterThanOrEqual(place.x - 0.01);
    expect(card.x + card.width).toBeLessThanOrEqual(place.x + place.width + 0.01);
    expect(card.y + card.height).toBeCloseTo(place.y + place.height);
    // The strap above it has room, too.
    expect(card.y).toBeGreaterThan(place.y + hang.unit);
  });

  it("is whole in the hand, and nothing covers it", () => {
    const card = edgesOf(show);
    expect(card.x).toBeGreaterThanOrEqual(15.9);
    expect(card.x + card.width).toBeLessThanOrEqual(width - 15.9);
    expect(card.y).toBeGreaterThanOrEqual(free.top + 15.9);
    expect(card.y + card.height).toBeLessThanOrEqual(height - free.bottom - 15.9);
  });

  it("comes towards the viewer, never into the wall", () => {
    expect(show.unit).toBeGreaterThan(hang.unit);
  });

  it("starts close by, straight before where it will hang", () => {
    expect(close.unit).toBeGreaterThan(hang.unit * 1.2);
    // The whole face, with the wall around it.
    expect(edgesOf(close).width).toBeLessThan(width * 0.92);
    expect(close.x).toBe(hang.x);
    expect(between(close, hang, 0)).toEqual(close);
    expect(between(close, hang, 1).unit).toBeCloseTo(hang.unit);
  });
});
