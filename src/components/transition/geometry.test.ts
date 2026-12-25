import { describe, expect, it } from "vitest";
import {
  coverRect,
  insetBetween,
  parseInset,
  pickFlight,
  scrollTarget,
} from "./geometry";

describe("geometry", () => {
  it("finds the full picture behind a cropped box", () => {
    const box = { x: 0, y: 0, width: 100, height: 100 };
    expect(coverRect(box, { width: 200, height: 100 }, [0.5, 0.5])).toEqual({
      x: -50,
      y: 0,
      width: 200,
      height: 100,
    });
  });

  it("measures how far one box sits inside another", () => {
    const small = { x: 20, y: 30, width: 50, height: 60 };
    const large = { x: 0, y: 10, width: 100, height: 200 };
    expect(insetBetween(small, large)).toEqual([20, 30, 120, 20]);
  });

  it("reads one to four inset values", () => {
    expect(parseInset("inset(5px)")).toEqual([5, 5, 5, 5]);
    expect(parseInset("inset(1px 2px round 28px)")).toEqual([1, 2, 1, 2]);
    expect(parseInset("inset(1px 2px 3px)")).toEqual([1, 2, 3, 2]);
    expect(parseInset("inset(1px -2px 3px 4.5px round 28px)")).toEqual([
      1, -2, 3, 4.5,
    ]);
    expect(parseInset("none")).toBeNull();
  });

  it("picks the right kind of move", () => {
    expect(pickFlight("/", "/project/filelog")).toEqual({
      kind: "open",
      id: "filelog",
    });
    expect(pickFlight("/project/filelog", "/")).toEqual({
      kind: "close",
      id: "filelog",
    });
    expect(pickFlight("/project/smartnas", "/project/eccc-website")).toEqual({
      kind: "next",
      id: "eccc-website",
    });
    expect(pickFlight("/play", "/about")).toBeNull();
    expect(pickFlight("/project/smartnas", "/nope")).toBeNull();
    // Work is on the same page as Play and About, whatever the address says.
    expect(pickFlight("/about", "/project/filelog")).toEqual({
      kind: "open",
      id: "filelog",
    });
    expect(pickFlight("/", "/project/billzone")).toBeNull();
  });

  it("restores scroll when returning home and on back, else has no place to return to", () => {
    expect(scrollTarget("PUSH", "/", 640)).toBe(640);
    expect(scrollTarget("POP", "/project/smartnas", 900)).toBe(900);
    expect(scrollTarget("PUSH", "/project/smartnas", 900)).toBeUndefined();
    expect(scrollTarget("POP", "/play", undefined)).toBeUndefined();
  });
});
