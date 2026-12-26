import { describe, expect, it } from "vitest";
import { handsAt } from "./time";

const at = (time: string) => Date.parse(time);

describe("the time in Phnom Penh", () => {
  it("turns every hand smoothly", () => {
    const hands = handsAt(at("2026-12-24T08:30:15Z"));
    expect(hands.hour * 12).toBeCloseTo(3 + 30.25 / 60);
    expect(hands.minute * 60).toBeCloseTo(30.25);
    expect(hands.second * 60).toBeCloseTo(15);
    expect(handsAt(at("2026-12-24T17:00:00Z"))).toEqual({ hour: 0, minute: 0, second: 0 });
  });

  it("is seven hours ahead of London in summer, too", () => {
    expect(handsAt(at("2026-07-01T00:00:00Z")).hour * 12).toBeCloseTo(7);
  });
});
