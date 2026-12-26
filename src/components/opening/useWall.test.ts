import { expect, it } from "vitest";
import { SPILL } from "./spill";
import { wallFor } from "./useWall";

it("keeps the card in the window beside the work, which is far longer", () => {
  const { wall, frame, place } = wallFor({
    base: { left: 276, top: 36 }, room: { left: 276, top: 260, width: 340, height: 1700 }, width: 1440, height: 900,
  });
  // As wide as the window, from its very top.
  expect(wall).toEqual({ left: -276, top: -36, width: 1440, height: 1960 + 900 * SPILL });
  expect(frame.height).toBe(900 * (1 + SPILL));
  // It goes along until the last project has gone.
  expect(wall.height - frame.height).toBe(1960 - 900);
  expect(place.left + place.width).toBe(616);
  expect(place.top + place.height).toBeLessThan(900);
});

it("leaves the card above the work on a phone, where it scrolls away", () => {
  const { wall, frame, place } = wallFor({
    base: { left: 20, top: 74 }, room: { left: 20, top: 360, width: 350, height: 420 }, width: 390, height: 844,
  });
  expect(wall.height).toBe(frame.height);
  expect(place).toEqual({ left: 20, top: 360, width: 350, height: 376 });
});

it("still has room for the card in a very low window", () => {
  const { place } = wallFor({
    base: { left: 276, top: 36 }, room: { left: 276, top: 260, width: 340, height: 1700 }, width: 1440, height: 480,
  });
  expect(place.height).toBeGreaterThanOrEqual(250);
});
