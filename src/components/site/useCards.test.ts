import { describe, expect, it } from "vitest";
import { SMALL } from "./paged";
import { cardAt } from "./useCards";

describe("cardAt", () => {
  it("is whole where it rests, and small before and after", () => {
    expect(cardAt(0).scale).toBe(1);
    expect(cardAt(-1).scale).toBeCloseTo(SMALL);
    expect(cardAt(1).scale).toBeCloseTo(SMALL);
    expect(cardAt(3).scale).toBeCloseTo(SMALL);
    expect(cardAt(0.5).scale).toBeGreaterThan(cardAt(0.9).scale);
  });

  it("stays next to the edge that is on screen", () => {
    expect(cardAt(-0.5).origin).toBe("50% 0");
    expect(cardAt(0.5).origin).toBe("50% 100%");
  });
});
