import { describe, expect, it } from "vitest";
import {
  FIRST, FURTHEST, GROOVE, isOver, LAST, needleAt, PARKED, partAt, radiusAt, swingAt, swingFor, swingTo,
} from "./arm";
import deck from "./deck.json";

describe("the arm", () => {
  it("rests beside the record and turns in over it", () => {
    expect(isOver(PARKED)).toBe(false);
    expect(PARKED).toBeLessThan(FIRST);
    expect(FIRST).toBeLessThan(LAST);
    expect(LAST).toBeLessThan(FURTHEST);
    expect(isOver(FIRST) && isOver(LAST)).toBe(true);
  });

  it("puts the needle as far from the middle as it says", () => {
    for (const radius of [1.4, 1, 0.7]) {
      const { x, z } = needleAt(swingAt(radius));
      expect(Math.hypot(x - deck.spindle[0], z + deck.spindle[1])).toBeCloseTo(radius, 5);
      expect(radiusAt(swingAt(radius))).toBeCloseTo(radius, 5);
    }
  });

  it("knows the place in the song from the place on the record, and back", () => {
    expect(partAt(FIRST)).toBeCloseTo(0, 5);
    expect(partAt(LAST)).toBeCloseTo(1, 5);
    for (const part of [0, 0.3, 0.8, 1]) expect(partAt(swingFor(part))).toBeCloseTo(part, 5);
    expect(radiusAt(swingFor(7))).toBeCloseTo(GROOVE.to, 5);
  });

  it("follows a hand, but never past its rest or onto the label", () => {
    const { x, z } = needleAt(swingAt(1.1));
    expect(radiusAt(swingTo(x, z))).toBeCloseTo(1.1, 5);
    expect(swingTo(4, 1)).toBe(PARKED);
    expect(swingTo(-2, 0)).toBe(FURTHEST);
  });
});
