import RAPIER from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 } from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { makeBody, WALL } from "./body";

beforeAll(async () => {
  await RAPIER.init();
});

type Body = ReturnType<typeof makeBody>;
/** Runs it for a while, in steps as long as a picture. */
const run = (body: Body, seconds: number, each: () => void = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    body.step(1 / 60);
    each();
  }
};
const far = (body: Body) => body.card.at.length();
/** How far it is turned away from the front, in radians. */
const turned = (body: Body) => body.card.turn.angleTo(new Quaternion());
const throwIt = (body: Body, to: Vector3) => {
  body.grab(new Vector3(1.6, -2, 0));
  body.drag(to);
  run(body, 0.5);
  body.release();
};

describe("the card on its cord", () => {
  it("hangs still, straight and in its place", () => {
    const body = makeBody(RAPIER);
    run(body, 2);
    expect(far(body)).toBeLessThan(0.03);
    expect(turned(body)).toBeLessThan(0.02);
    expect(body.resting).toBe(true);
    body.dispose();
  });

  it("follows the hand that holds it", () => {
    const body = makeBody(RAPIER);
    body.grab(new Vector3(0, -1, 0));
    body.drag(new Vector3(3, -2, 0.6));
    run(body, 1.2);
    expect(body.held()!.distanceTo(new Vector3(3, -2, 0.6))).toBeLessThan(0.6);
    expect(body.resting).toBe(false);
    body.dispose();
  });

  it.each([new Vector3(5, 1, 1), new Vector3(-5, -3, 0.5), new Vector3(1, -5, 1.4), new Vector3(0, 5, 2)])(
    "swings back to where it hung, wherever it is let go",
    (to) => {
      const body = makeBody(RAPIER);
      throwIt(body, to);
      expect(far(body)).toBeGreaterThan(1);
      let past = false;
      const side = Math.sign(body.card.at.x);
      run(body, 11, () => (past ||= Math.sign(body.card.at.x) === -side));
      expect(past).toBe(true);
      expect(far(body)).toBeLessThan(0.05);
      expect(turned(body)).toBeLessThan(0.04);
      expect(body.resting).toBe(true);
      body.dispose();
    }
  );

  it("knocks against the wall, and never goes through it", () => {
    const body = makeBody(RAPIER);
    let knocks = 0;
    body.grab(new Vector3(0, -3, 0));
    body.drag(new Vector3(0, -1, 5));
    run(body, 0.5);
    body.release();
    for (let i = 0; i < 300; i++) {
      knocks += body.step(1 / 60).length;
      expect(body.card.at.z).toBeGreaterThan(WALL - 0.1);
    }
    expect(knocks).toBeGreaterThan(0);
    body.dispose();
  });

  it("comes to the front, still and straight, while someone works on it", () => {
    const body = makeBody(RAPIER);
    const place = new Vector3(0.5, 0.4, 3);
    throwIt(body, new Vector3(4, 0, 1));
    body.show(place);
    run(body, 3.5);
    expect(body.card.at.distanceTo(place)).toBeLessThan(0.03);
    expect(turned(body)).toBeLessThan(0.02);
    expect(body.resting).toBe(true);
    body.show(null);
    expect(body.resting).toBe(false);
    run(body, 9);
    expect(far(body)).toBeLessThan(0.05);
    body.dispose();
  });

  it("turns around once on its way, and shows its back", () => {
    const body = makeBody(RAPIER);
    body.show(new Vector3(0, 0, 3), "around");
    let back = 0;
    run(body, 3.5, () => {
      if (new Vector3(0, 0, 1).applyQuaternion(body.card.turn).z < -0.5) back++;
    });
    expect(back).toBeGreaterThan(5);
    expect(turned(body)).toBeLessThan(0.02);
    expect(body.resting).toBe(true);
    body.dispose();
  });

  it.each([false, true])("lies on its back in the hand, and turns to its front again (still: %s)", (still) => {
    const body = makeBody(RAPIER, still);
    const place = new Vector3(0.4, 0.3, 3);
    body.show(place, "over");
    run(body, 3.5);
    expect(turned(body)).toBeGreaterThan(Math.PI - 0.03);
    expect(body.card.at.distanceTo(place)).toBeLessThan(0.03);
    expect(body.resting).toBe(true);
    // A new place, as when the window changes, does not turn it once more.
    const next = new Vector3(0.6, 0.2, 3);
    body.show(next, "over");
    let least = Math.PI;
    run(body, 1.5, () => (least = Math.min(least, turned(body))));
    expect(least).toBeGreaterThan(Math.PI - 0.1);
    body.show(null);
    run(body, 10);
    expect(turned(body)).toBeLessThan(0.04);
    expect(far(body)).toBeLessThan(0.06);
    body.dispose();
  });

  it("falls in from above", () => {
    const body = makeBody(RAPIER);
    body.drop();
    expect(body.card.at.y).toBeGreaterThan(7);
    run(body, 8);
    expect(far(body)).toBeLessThan(0.05);
    body.drop(13);
    expect(body.card.at.y).toBeCloseTo(13);
    run(body, 8);
    expect(far(body)).toBeLessThan(0.05);
    body.dispose();
  });

  it("goes straight home for people who asked for less motion", () => {
    const body = makeBody(RAPIER, true);
    throwIt(body, new Vector3(5, 0, 1));
    let past = 0;
    run(body, 3, () => (past = Math.max(past, -body.card.at.x)));
    expect(past).toBeLessThan(0.35);
    expect(far(body)).toBeLessThan(0.1);
    body.dispose();
  });
});
