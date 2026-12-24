import { Vector3 } from "three";
import { beforeEach, describe, expect, it } from "vitest";
import { RISE, Shelf, type News } from "./shelf";

const layouts = [
  { beside: true, deck: [2.2, 0.1], crate: [-2.55, 0.25] },
  { beside: false, deck: [0, 1.7], crate: [0, -2.1] },
] as const;

describe.each(layouts)("the records, crate beside the player: $beside", (layout) => {
  let shelf: Shelf;
  const run = (seconds: number, clear = true) => {
    const all: News = { slid: [], landed: [], left: [], home: [] };
    for (let i = 0; i < seconds * 60; i++) {
      const news = shelf.step(1 / 60, clear);
      for (const key of Object.keys(all) as (keyof News)[]) all[key].push(...news[key]);
    }
    return all;
  };
  beforeEach(() => {
    shelf = new Shelf(5, { ...layout, deck: [...layout.deck], crate: [...layout.crate] });
  });

  it("brings a record to the platter and lies it flat on the spindle", () => {
    shelf.choose(2);
    expect(run(2.5)).toEqual({ slid: [2], landed: [2], left: [], home: [] });
    const { position, quaternion } = shelf.disc(2);
    expect(position.distanceTo(shelf.spindle)).toBeLessThan(1e-6);
    expect(new Vector3(0, 1, 0).applyQuaternion(quaternion).y).toBeCloseTo(1, 6);
    expect(shelf.moving).toBe(false);
    expect(shelf.rises[2]).toBe(RISE.playing);
  });

  it("never jumps on the way", () => {
    shelf.choose(4);
    let last = shelf.disc(4).position;
    for (let i = 0; i < 150; i++) {
      shelf.step(1 / 60, true);
      const { position } = shelf.disc(4);
      expect(position.distanceTo(last)).toBeLessThan(0.45);
      last = position;
    }
  });

  it("takes the old record off before the new one lands", () => {
    shelf.choose(0);
    run(2.5);
    shelf.choose(3);
    const order: string[] = [];
    for (let i = 0; i < 300; i++) {
      const news = shelf.step(1 / 60, true);
      if (news.left.length) order.push("left");
      if (news.landed.length) order.push("landed");
      expect(shelf.flights.filter(({ at }) => at > 0.88).length).toBeLessThan(2);
    }
    expect(order).toEqual(["left", "landed"]);
    expect(shelf.flights[0].at).toBe(0);
    expect(shelf.flights[3].at).toBe(1);
  });

  it("waits for the arm to be out of the way", () => {
    shelf.choose(0);
    run(2.5);
    shelf.choose(null);
    run(1, false);
    expect(shelf.flights[0].at).toBe(1);
    expect(run(3).home).toEqual([0]);
  });

  it("follows a hand, and lands when let go over the player", () => {
    const at = new Vector3(1, 2, 0.5);
    shelf.hold(1, at);
    run(0.5);
    expect(shelf.disc(1).position.distanceTo(at)).toBeLessThan(1e-6);
    shelf.drop(true);
    expect(run(1).landed).toEqual([1]);
    expect(shelf.disc(1).position.distanceTo(shelf.spindle)).toBeLessThan(1e-6);
  });

  it("goes back into its sleeve when let go somewhere else", () => {
    shelf.hold(1, new Vector3(-3, 2, 2));
    run(0.5);
    shelf.drop(false);
    expect(run(2.5).home).toEqual([1]);
    expect(shelf.moving).toBe(false);
  });

  it("survives someone who changes their mind all the time", () => {
    for (let i = 0; i < 40; i++) {
      shelf.choose(i % 7 === 6 ? null : (i * 3) % 5);
      if (i % 4 === 0) shelf.hold((i * 2) % 5, new Vector3(i % 3, 1, 0));
      run(0.21, i % 3 > 0);
      if (i % 4 === 0) shelf.drop(i % 8 === 0);
    }
    shelf.choose(2);
    run(6);
    expect(shelf.flights.map(({ at }) => at)).toEqual([0, 0, 1, 0, 0]);
  });
});
