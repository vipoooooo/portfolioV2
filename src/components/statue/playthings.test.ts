// @vitest-environment node
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Feather } from "./feather";
import { makeShakeEar } from "./shaking";
import { paceAfter } from "./slow";

it("slows time down at once, and lets it go again smoothly", () => {
  expect(paceAfter(0)).toBeLessThan(0.2);
  expect(paceAfter(0.8)).toBeLessThan(0.2);
  expect(paceAfter(2)).toBe(1);
  for (let t = 0; t < 2; t += 0.02)
    expect(Math.abs(paceAfter(t + 0.02) - paceAfter(t))).toBeLessThan(0.06);
});

describe("shaking a phone", () => {
  const moved = (x: number, y = 0, z = 0) => ({ acceleration: { x, y, z } });

  it("ignores walking, and phones that do not say", () => {
    const ear = makeShakeEar();
    expect(ear(moved(4, 6, 3), 0)).toBeNull();
    expect(ear({ acceleration: null }, 10)).toBeNull();
  });

  it("pushes the way it was shaken, once a shake", () => {
    const ear = makeShakeEar();
    const push = ear(moved(-22), 0)!;
    expect(push.x).toBeLessThan(-0.7);
    expect(Math.hypot(push.x, push.y, push.z)).toBeLessThanOrEqual(1);
    expect(ear(moved(25), 100)).toBeNull();
    expect(ear(moved(25), 900)!.x).toBeGreaterThan(0.7);
  });

  it("falls to a side when it is shaken up and down", () => {
    const push = makeShakeEar(() => 0.9)(moved(0, 24), 0)!;
    expect(push.x).toBeGreaterThan(0.7);
    expect(push.y).toBe(0);
  });
});

describe("the feather", () => {
  const spot = new Vector3(0.1, 0.4, 0.1);
  const run = (feather: Feather, seconds: number, each?: () => void) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      feather.step(1 / 60);
      each?.();
    }
  };

  it("strokes the spot to both sides, then drifts down and is gone", () => {
    const feather = new Feather();
    expect(feather.resting).toBe(true);
    feather.tickle(spot);
    const sides: number[] = [];
    run(feather, 0.9, () => sides.push(feather.at.x - spot.x));
    expect(Math.min(...sides)).toBeLessThan(-0.015);
    expect(Math.max(...sides)).toBeGreaterThan(0.015);
    run(feather, 5);
    expect(feather.size).toBe(0);
    expect(feather.resting).toBe(true);
  });

  it("follows the hand and rests there", () => {
    const feather = new Feather();
    feather.poise(new Vector3());
    feather.poise(spot);
    run(feather, 1);
    expect(feather.at.distanceTo(spot)).toBeLessThan(0.001);
    expect(feather.resting).toBe(true);
  });
});
