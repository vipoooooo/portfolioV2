import { describe, expect, it } from "vitest";
import { ABOVE } from "../badge/view";
import { edgesOf, spotsIn } from "./spots";

const SCREENS = [
  { size: [1440, 900], place: { x: 276, y: 260, width: 340, height: 600 }, free: { top: 240, bottom: 0, right: 800 } },
  { size: [1024, 700], place: { x: 276, y: 260, width: 220, height: 400 }, free: { top: 240, bottom: 0, right: 500 } },
  { size: [375, 640], place: { x: 20, y: 160, width: 335, height: 390 }, free: { top: 74, bottom: 84, right: 0 } },
  { size: [320, 520], place: { x: 20, y: 150, width: 280, height: 280 }, free: { top: 74, bottom: 84, right: 0 } },
] as const;

it("comes forward even where there is no room for it", () => {
  const { hang, show } = spotsIn([667, 375], { x: 400, y: 74, width: 220, height: 290 }, { top: 74, bottom: 78, right: 0 });
  expect(show.unit).toBeGreaterThan(hang.unit);
});

describe.each(SCREENS)("the card in a window of $size", ({ size, place, free }) => {
  const [width, height] = size;
  const { hang, show } = spotsIn([width, height], place, free);

  it("hangs in the room that the page left for it", () => {
    const card = edgesOf(hang);
    expect(card.x).toBeGreaterThanOrEqual(place.x - 0.01);
    expect(card.x + card.width).toBeLessThanOrEqual(place.x + place.width + 0.01);
    expect(card.y + card.height).toBeLessThanOrEqual(place.y + place.height + 0.01);
    // The clip above it is level with the top of its place, however high that is.
    expect(card.y - ABOVE * hang.unit).toBeCloseTo(place.y);
  });

  it("is whole in the hand, and nothing covers it", () => {
    const card = edgesOf(show);
    expect(card.x).toBeGreaterThanOrEqual(15.9);
    expect(card.x + card.width).toBeLessThanOrEqual(width - free.right - 15.9);
    expect(card.y).toBeGreaterThanOrEqual(free.top + 15.9);
    expect(card.y + card.height).toBeLessThanOrEqual(height - free.bottom - 15.9);
  });

  it("comes towards the viewer, never into the wall", () => {
    expect(show.unit).toBeGreaterThan(hang.unit);
  });
});
