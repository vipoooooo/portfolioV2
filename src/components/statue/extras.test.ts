// @vitest-environment node
import { readFileSync } from "node:fs";
import RAPIER from "@dimforge/rapier3d-compat";
import { Vector3 } from "three";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Blueprint } from "./cracks";
import { read, toBody, toRoom, turnOf } from "./hand";
import { Room, type Blow } from "./room";

const blueprint: Blueprint = JSON.parse(
  readFileSync("src/assets/play/statue-pieces.json", "utf8")
);
beforeAll(() => RAPIER.init());

let room: Room;
beforeEach(() => {
  let seed = 7;
  room = new Room(RAPIER, blueprint, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  });
  room.setWalls({ left: 0.8, right: 0.8, spread: 0.12 });
  run(1.5);
  return () => room.free();
});
const run = (seconds: number, each?: () => void) => {
  const blows: Blow[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    blows.push(...room.advance(1 / 60));
    each?.();
  }
  return blows;
};
const aimAt = (x: number, y: number) => {
  const eye = new Vector3(0, 0.65, 2.2);
  const along = new Vector3(x, y, 0.1).sub(eye).normalize();
  const point = room.look(eye, along)?.point ?? new Vector3(x, y, 0.1);
  return { point, along };
};
const bowl = (x = 0.02, y = 0.45, hold = 1.3) => {
  const { point } = aimAt(x, y);
  room.aim(point);
  const blows = run(hold);
  room.bowl();
  return [...blows, ...run(1.8)];
};

describe("the bowling ball", () => {
  it("waits on the floor beside the statue", () => {
    expect(room.ball).toBeNull();
    room.bringBall();
    run(2);
    const { x, y } = room.ball!.translation();
    expect(x).toBeLessThan(-0.2);
    expect(y).toBeCloseTo(0.085, 2);
    expect(room.lumps).toHaveLength(1);
    expect(room.resting).toBe(true);
  });

  it("breaks more than one swing of the hammer, and stays in the room", () => {
    const { point, along } = aimAt(0.02, 0.45);
    room.strike(point, new Vector3(0, 0, 1), along);
    run(1.5);
    const byHammer = room.lumps.length;
    room.stand();
    run(1);
    const blows = bowl();
    expect(blows.some(({ kind }) => kind === "ball")).toBe(true);
    expect(room.lumps.length).toBeGreaterThan(byHammer);
    run(4);
    const { x, y, z } = room.ball!.translation();
    expect(Math.abs(x)).toBeLessThan(0.85);
    expect(y).toBeGreaterThan(0.05);
    expect(z).toBeLessThan(0.42);
    expect(z).toBeGreaterThan(-0.8);
  });

  it("comes up into the hand, and gets stronger the longer it is held", () => {
    const { point } = aimAt(0.02, 0.45);
    room.aim(point);
    run(0.3);
    const early = room.power!;
    expect(early).toBeGreaterThan(0.1);
    expect(room.ball!.translation().z).toBeGreaterThan(0.5);
    run(0.6);
    const { z } = room.ball!.translation();
    expect(room.power).toBeGreaterThan(early);
    run(2);
    expect(room.power).toBe(1);
    // It winds back, and waits there for as long as it takes.
    expect(room.ball!.translation().z).toBeGreaterThan(z);
    expect(room.lumps).toHaveLength(1);
  });

  it("flies faster and breaks more after a long hold than after a short one", () => {
    const thrown = (hold: number) => {
      room.stand();
      run(1);
      room.aim(aimAt(0.02, 0.45).point);
      run(hold);
      room.bowl();
      let fastest = 0;
      run(1.8, () => {
        fastest = Math.max(fastest, read(room.ball!.linvel()).length());
      });
      return { fastest, parts: room.lumps.length };
    };
    const soft = thrown(0.05);
    const hard = thrown(1.4);
    expect(soft.fastest).toBeLessThan(7.5);
    expect(hard.fastest).toBeGreaterThan(9);
    expect(hard.parts).toBeGreaterThan(soft.parts + 5);
  });

  it.each([0.2, 0.7, 1.3])("hits what was aimed at after holding for %f s", (hold) => {
    const { point } = aimAt(0.02, 0.45);
    const blow = bowl(0.02, 0.45, hold).find(({ kind }) => kind === "ball")!;
    expect(blow.point.distanceTo(point)).toBeLessThan(0.09);
  });

  it("is put back without harm by someone who changes their mind", () => {
    room.aim(aimAt(0.02, 0.45).point);
    run(1);
    room.putBall();
    run(3);
    expect(room.lumps).toHaveLength(1);
    expect(room.power).toBeNull();
    expect(room.ball!.translation().z).toBeLessThan(0.42);
  });

  it("goes back to its place when the statue is mended", () => {
    bowl();
    room.mend();
    run(2);
    expect(room.lumps).toHaveLength(1);
    expect(room.ball!.translation().x).toBeLessThan(-0.2);
  });
});

it("lets things fall six times slower on the moon", () => {
  const fall = (moon: boolean) => {
    room.setMoon(moon);
    room.drop(1);
    const from = read(room.lumps[0].body.linvel()).y;
    run(0.2);
    return from - read(room.lumps[0].body.linvel()).y;
  };
  expect(fall(false) / fall(true)).toBeCloseTo(6.06, 0);
});

it("falls over when the phone is shaken hard, but not from a nudge", () => {
  const upright = () =>
    Math.max(...room.lumps.map(({ body }) => new Vector3(0, 1, 0).applyQuaternion(turnOf(body)).y));
  room.shake(new Vector3(0.15, 0, 0));
  run(2);
  expect(room.lumps).toHaveLength(1);
  expect(upright()).toBeGreaterThan(0.99);
  room.shake(new Vector3(1, 0, 0));
  run(2.5);
  expect(room.lumps.length > 1 || upright() < 0.5).toBe(true);
});

describe("putting pieces together by hand", () => {
  /** The largest lump, and the largest one that broke off it. */
  const broken = () => {
    bowl();
    bowl(-0.05, 0.3);
    run(2);
    const [main, ...rest] = [...room.lumps].sort((a, b) => b.pieces.length - a.pieces.length);
    const beside = (piece: number) => blueprint.bonds.some(([a, b]) =>
      (a === piece && main.pieces.includes(b)) || (b === piece && main.pieces.includes(a)));
    const fell = ({ body }: (typeof rest)[number]) =>
      read(body.translation()).distanceTo(read(main.body.translation())) > 0.2;
    const part = rest.find((lump) => fell(lump) && lump.pieces.some(beside))!;
    return { main, part };
  };
  /** Carries a lump away from the rest, and then to where it broke off. */
  const bring = ({ main, part }: ReturnType<typeof broken>) => {
    const middle = read(part.body.worldCom());
    const local = toBody(part.body, middle);
    room.grab(part.body, middle);
    run(1, () => room.haul(new Vector3(0.55, 0.75, 0.1)));
    expect(room.lumps).toContain(part);
    const home = toRoom(main.body, local);
    run(2, () => room.haul(home));
    return part.pieces;
  };

  it("joins what is brought next to where it broke off, and it holds", () => {
    const both = broken();
    const alone = both.part.pieces.length;
    const count = room.lumps.length;
    const pieces = bring(both);
    room.letGo();
    run(1);
    const whole = room.lumps.find((lump) => lump.pieces.includes(pieces[0]))!;
    expect(whole.pieces.length).toBeGreaterThan(alone);
    expect(whole.body.isDynamic()).toBe(true);
    expect(room.lumps.length).toBeLessThan(count);
    expect(room.joined).toBeGreaterThan(0);
    // Every piece is still there, once.
    expect(room.lumps.flatMap((lump) => lump.pieces).sort((a, b) => a - b))
      .toEqual(blueprint.pieces.map((_, i) => i));
    expect(room.gold.some((join) => join > 0)).toBe(true);
  });

  it("lets go of a piece that is picked up, instead of joining it again", () => {
    const { part } = broken();
    room.grab(part.body, read(part.body.worldCom()));
    run(0.6);
    expect(room.lumps).toContain(part);
  });

  it("does nothing by itself, without a hand", () => {
    broken();
    const before = room.lumps.length;
    run(3);
    expect(room.lumps).toHaveLength(before);
    expect(room.joined).toBe(0);
  });

  it("can be reset half way", () => {
    bring(broken());
    room.mend();
    run(2);
    expect(room.lumps).toHaveLength(1);
    expect(room.resting).toBe(true);
  });

  it("survives someone who does everything at once", () => {
    let seed = 11;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let turn = 0; turn < 60; turn++) {
      const { point, along } = aimAt(chance() * 0.8 - 0.4, chance() * 0.6);
      const what = chance();
      if (what < 0.2) room.strike(point, new Vector3(0, 0, 1), along);
      else if (what < 0.35) {
        room.aim(point);
        run(chance());
        if (chance() < 0.7) room.bowl();
        else if (chance() < 0.5) room.putBall();
      }
      else if (what < 0.4) room.mend();
      else if (what < 0.45) room.shake(new Vector3(chance() < 0.5 ? -1 : 1, 0, 0));
      else if (!room.mending) {
        const lump = room.lumps[Math.floor(chance() * room.lumps.length)];
        room.grab(lump.body, read(lump.body.worldCom()));
        const at = new Vector3(chance() - 0.5, 0.1 + chance() * 0.6, chance() * 0.2);
        run(0.4, () => room.haul(at));
        if (chance() < 0.7) room.letGo();
      }
      run(0.15);
      if (!room.mending)
        expect(room.lumps.flatMap(({ pieces }) => pieces)).toHaveLength(blueprint.pieces.length);
    }
    room.mend();
    run(2);
    expect(room.lumps).toHaveLength(1);
  }, 20000);
});
