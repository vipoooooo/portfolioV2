import type { Blow } from "./room";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { burst, LIMITS, makeEar, stepBits, strengthOf, type Bit } from "./debris";

const hit = (strength: number): Blow => ({
  kind: "steel",
  thing: 1,
  size: 0.5,
  point: new Vector3(0, 0, 0),
  normal: new Vector3(0, 1, 0),
  strength,
});

const count = (bits: Bit[], kind: Bit["kind"]) =>
  bits.filter((bit) => bit.kind === kind).length;

describe("debris", () => {
  it("leaves nothing when nothing was hit", () => {
    expect(burst([])).toEqual([]);
  });

  it("throws out more the harder it lands", () => {
    expect(strengthOf([hit(0.3), hit(1)])).toBe(1);
    const soft = burst([hit(0.2)]);
    const hard = burst([hit(1)]);
    expect(count(hard, "dust")).toBeGreaterThan(count(soft, "dust"));
    expect(count(hard, "chip")).toBeGreaterThan(count(soft, "chip"));
  });

  it("keeps chips on the floor and clears everything away", () => {
    let bits = burst([hit(1)]);
    for (let t = 0; t < 2.5; t += 1 / 60) {
      bits = stepBits(bits, 1 / 60);
      for (const { kind, position, size } of bits) {
        if (kind === "chip") expect(position.y).toBeGreaterThanOrEqual(size);
      }
    }
    expect(bits).toEqual([]);
  });

  it("answers a blow once, not in every moment that it lasts", () => {
    const listen = makeEar();
    expect(listen([hit(0.8)], 1 / 60)).toBe(0.8);
    expect(listen([hit(0.7)], 1 / 60)).toBe(0);
    expect(listen([hit(1)], 1 / 60)).toBe(1);
    expect(listen([], 0.6)).toBe(0);
    expect(listen([hit(0.4)], 1 / 60)).toBe(0.4);
  });

  it("never holds more than it can draw", () => {
    const bits = stepBits(
      Array.from({ length: 12 }, () => burst([hit(1)])).flat(),
      0.01
    );
    expect(count(bits, "dust")).toBe(LIMITS.dust);
    expect(count(bits, "chip")).toBe(LIMITS.chip);
  });
});
