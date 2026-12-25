import { describe, expect, it } from "vitest";
import { develop, measure, part, PHOTO, settle } from "./photo";
import { HEAD } from "./portrait";

/** A head and shoulders on a small mask. */
const person = (width: number, height: number, top: number, middle: number) =>
  Uint8Array.from({ length: width * height }, (_, i) => {
    const [x, y] = [(i % width) / width, Math.floor(i / width) / height];
    const half = y < top ? 0 : y < 0.7 ? 0.12 : 0.35;
    return Math.abs(x - middle) < half ? 255 : 0;
  });

describe("the photo for the card", () => {
  it.each([[1280, 720], [720, 1280], [640, 480]])("takes a part of a camera of %i by %i that is not stretched", (...size) => {
    const { x, y, width, height } = part(size);
    expect(width / height).toBeCloseTo(PHOTO.width / PHOTO.height, 2);
    expect(Math.min(x, y)).toBeGreaterThan(0);
    expect(x + width).toBeLessThan(size[0]);
    expect(y + height).toBeLessThan(size[1]);
  });

  it("finds a person, and nobody in an empty room", () => {
    const found = measure(person(100, 70, 0.3, 0.6), 100, 70)!;
    expect(found.top).toBeCloseTo(0.3, 1);
    expect((found.left + found.right) / 2).toBeCloseTo(0.6, 1);
    expect(measure(new Uint8Array(7000), 100, 70)).toBeNull();
  });

  it("brings the head up to its place, and leaves no gap below", () => {
    const { scale, y } = settle({ top: 0.25, left: 0.4, right: 0.6, much: 0.4 });
    expect(y + 0.25 * scale).toBeCloseTo(HEAD.top, 1);
    expect(y + scale).toBeCloseTo(1);
    // Someone far away is not blown up without end.
    expect(settle({ top: 0.8, left: 0.4, right: 0.6, much: 0.1 }).scale).toBe(1.5);
  });

  it("is a little brighter, and stays in order", () => {
    const values = [0, 0.2, 0.4, 0.6, 0.8, 1].map((value) => develop(value, [0.1, 0.7]));
    expect([...values].sort((a, b) => a - b)).toEqual(values);
    expect(develop(0.4, [0.1, 0.7])).toBeGreaterThan(0.4);
    expect(develop(1, [0, 1])).toBe(1);
  });
});
