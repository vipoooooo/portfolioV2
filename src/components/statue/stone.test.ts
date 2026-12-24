// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { crackle, grind, knock, RATE } from "./stone";

let seed = 5;
beforeEach(() => void (seed = 5));
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** How much energy lies in each band of 40 Hz, up to 12 kHz. */
const spectrum = (sound: Float32Array) => {
  const long = Math.min(sound.length, 4096);
  return Array.from({ length: 300 }, (_, band) => {
    const step = (2 * Math.PI * (band * 40 + 20)) / RATE;
    let [a, b] = [0, 0];
    for (let i = 0; i < long; i++) {
      a += sound[i] * Math.cos(step * i);
      b += sound[i] * Math.sin(step * i);
    }
    return a * a + b * b;
  });
};
const sum = (list: number[]) => list.reduce((all, value) => all + value, 0);
const centre = (bands: number[]) =>
  sum(bands.map((energy, i) => energy * (i * 40 + 20))) / sum(bands);
/** When this share of the energy has been heard, in seconds. */
const heard = (sound: Float32Array, share: number) => {
  const all = sound.reduce((total, value) => total + value * value, 0);
  let so = 0;
  return sound.findIndex((value) => (so += value * value) >= all * share) / RATE;
};

describe("stone", () => {
  it.each([0, 0.25, 0.5, 1])("of size %f knocks: sharp and dry, not a drum", (size) => {
    for (let i = 0; i < 6; i++) {
      const sound = knock(size, 1, random);
      const bands = spectrum(sound);
      const all = sum(bands);
      expect(heard(sound, 0.5)).toBeLessThan(0.014);
      expect(heard(sound, 0.95)).toBeLessThan(0.07);
      // Hardly any bass, and no note that stands out.
      expect(sum(bands.slice(0, 5)) / all).toBeLessThan(0.08);
      const note = Math.max(...bands.map((_, b) => sum(bands.slice(b, b + 3))));
      expect(note / all).toBeLessThan(0.35);
    }
  });

  it("sounds higher the smaller it is, and duller the softer it is hit", () => {
    const pitch = (size: number, hard: number) =>
      sum(Array.from({ length: 8 }, () => centre(spectrum(knock(size, hard, random))))) / 8;
    expect(pitch(0.1, 1)).toBeGreaterThan(pitch(1, 1) * 1.4);
    expect(pitch(0.6, 1)).toBeGreaterThan(pitch(0.6, 0.1) * 1.2);
  });

  it("never sounds the same twice", () => {
    expect(knock(0.5, 1, random)).not.toEqual(knock(0.5, 1, random));
  });

  it("stays within what a speaker can play", () => {
    for (const sound of [knock(1, 1, random), crackle(0.2, random), grind(0.6, random)]) {
      const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
      expect(peak).toBeCloseTo(1, 5);
      expect(Math.abs(sound[sound.length - 1])).toBeLessThan(0.02);
    }
  });
});
