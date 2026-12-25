// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { cut, REAL_RATE } from "./recording";

it("cuts the recording into a snap and separate clicks", () => {
  const bytes = readFileSync("src/assets/play/stone-break.wav");
  expect(bytes.readUInt32LE(24)).toBe(REAL_RATE);
  const { whole, snap, clicks } = cut(new Uint8Array(bytes).buffer);
  expect(whole.length / REAL_RATE).toBeCloseTo(0.426, 2);
  expect(clicks).toHaveLength(6);
  for (const sound of [snap, ...clicks]) {
    const loud = sound.map(Math.abs);
    const peak = Math.max(...loud);
    expect(peak).toBeGreaterThan(0.6);
    // It starts at once, and is over before it is cut off.
    expect(loud.findIndex((value) => value > peak / 2) / REAL_RATE).toBeLessThan(0.012);
    expect(loud[0]).toBe(0);
    expect(loud[loud.length - 1]).toBe(0);
  }
});
