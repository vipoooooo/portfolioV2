import { describe, expect, it } from "vitest";
import { restingPiece, stepPiece, type Piece } from "./spring";

const FRAME = 1 / 60;

/** Runs the spring for up to `seconds`; returns how long it moved. */
const settle = (piece: Piece, seconds: number) => {
  for (let time = 0; time < seconds; time += FRAME) {
    if (!stepPiece(piece, FRAME)) return time;
  }
  return Infinity;
};

describe("stepPiece", () => {
  it("brings a dropped piece home and then stops", () => {
    const piece = { ...restingPiece(), x: 200 };
    expect(settle(piece, 5)).toBeLessThan(5);
    expect(piece.x).toBe(0);
    expect(piece.scale).toBe(1);
  });

  it("does not move a held piece", () => {
    const piece = { ...restingPiece(), x: 200, held: true };
    for (let i = 0; i < 60; i++) expect(stepPiece(piece, FRAME)).toBe(true);
    expect(piece.x).toBe(200);
    expect(piece.scale).toBeCloseTo(1.08, 2);
  });

  it("waits before it starts", () => {
    const piece = { ...restingPiece(), x: 200, wait: 0.1 };
    expect(stepPiece(piece, FRAME)).toBe(true);
    expect(piece.x).toBe(200);
  });

  it("stays calm after a long pause between frames", () => {
    const piece = { ...restingPiece(), x: 200 };
    stepPiece(piece, 10);
    expect(Math.abs(piece.x)).toBeLessThanOrEqual(200);
  });
});
