import { describe, expect, it } from "vitest";
import { handsAt, sayGap, sayTime, stampTime } from "./time";

const at = (time: string) => Date.parse(time);

describe("the time in Phnom Penh", () => {
  it("is seven hours ahead of London in winter, in summer too", () => {
    expect(sayTime(at("2026-12-24T12:42:00Z"))).toBe("7:42 pm, Thursday");
    expect(sayTime(at("2026-07-01T00:05:00Z"))).toBe("7:05 am, Wednesday");
    expect(stampTime(at("2026-12-24T12:42:59Z"))).toBe("2026-12-24T19:42+07:00");
  });

  it("knows noon, midnight and the next day", () => {
    expect(sayTime(at("2026-12-24T05:00:00Z"))).toBe("12:00 pm, Thursday");
    expect(sayTime(at("2026-12-24T17:00:00Z"))).toBe("12:00 am, Friday");
  });

  it("turns every hand smoothly", () => {
    const hands = handsAt(at("2026-12-24T08:30:15Z"));
    expect(hands.hour * 12).toBeCloseTo(3 + 30.25 / 60);
    expect(hands.minute * 60).toBeCloseTo(30.25);
    expect(hands.second * 60).toBeCloseTo(15);
    expect(handsAt(at("2026-12-24T17:00:00Z"))).toEqual({ hour: 0, minute: 0, second: 0 });
  });

  it("tells how far that is from the visitor", () => {
    expect(sayGap(-420)).toBe("at the same time as you");
    expect(sayGap(0)).toBe("7 hours ahead of you");
    expect(sayGap(480)).toBe("15 hours ahead of you");
    expect(sayGap(-480)).toBe("1 hour behind you");
    expect(sayGap(-330)).toBe("1½ hours ahead of you");
    expect(sayGap(-345)).toBe("1¼ hours ahead of you");
    expect(sayGap(-390)).toBe("½ hour ahead of you");
  });
});
