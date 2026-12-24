import { describe, expect, it } from "vitest";
import type { Join } from "./cracks";
import { findSeams, gild } from "./seams";

const join = (a: number, b: number): Join => [a, b, 1, 0, 0, 0, 1];
/** Three pieces in a row: 0 meets 1 at x = 1, and 1 meets 2 at x = 2. */
const joins = [join(0, 1), join(1, 2)];
const vertices = [
  { x: 0, piece: 0 },
  { x: 1, piece: 0 },
  { x: 1, piece: 1 },
  { x: 1.2, piece: 1 },
  { x: 1.9, piece: 1 },
  { x: 2, piece: 1 },
  { x: 2, piece: 2 },
  { x: 1, piece: 1, inside: true },
];
const seams = findSeams(
  {
    count: vertices.length,
    places: Float32Array.from(vertices.flatMap(({ x }) => [x, 0, 0])),
    pieces: vertices.map(({ piece }) => piece),
    inside: vertices.map(({ inside }) => inside ?? false),
  },
  joins
);

describe("seams", () => {
  it("gilds both sides of a mended join, and nothing at the others", () => {
    const into = new Uint8Array(vertices.length * 2);
    gild(seams, Uint8Array.of(1, 0), Uint8Array.of(0, 0), into);
    const fresh = vertices.map((_, i) => into[i * 2 + 1]);
    expect(fresh).toEqual([255, 255, 255, 255, 0, 0, 0, 0]);
  });

  it("tells gold that was there already from gold that is new", () => {
    const into = new Uint8Array(vertices.length * 2);
    gild(seams, Uint8Array.of(1, 1), Uint8Array.of(1, 0), into);
    expect([into[2], into[3]]).toEqual([255, 0]);
    expect([into[12], into[13]]).toEqual([0, 255]);
  });
});
