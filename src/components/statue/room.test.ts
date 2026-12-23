// @vitest-environment node
import { readFileSync } from "node:fs";
import RAPIER from "@dimforge/rapier3d-compat";
import { Vector3 } from "three";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Blueprint } from "./cracks";
import { read, turnOf } from "./hand";
import { Room, type Blow } from "./room";
import { STRIKE_AT } from "./swing";

const blueprint: Blueprint = JSON.parse(
  readFileSync("public/play/statue-pieces.json", "utf8")
);
const LOOK = new Vector3(0, -0.1, -1);

beforeAll(() => RAPIER.init());

let room: Room;
beforeEach(() => {
  // The same cracks every time.
  let seed = 7;
  room = new Room(RAPIER, blueprint, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  });
  room.setWalls({ left: 0.8, right: 0.8, spread: 0.12 });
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
const settle = () => {
  room.stand();
  run(1.5);
};
/** Presses on a spot, as someone in front of it would. */
const press = (x = 0.02, y = 0.45) => {
  const eye = new Vector3(0, 0.65, 2.2);
  const along = new Vector3(x, y, 0.1).sub(eye).normalize();
  const seen = room.look(eye, along);
  if (!seen) throw new Error(`Nothing to hit at ${x}, ${y}`);
  room.strike(seen.point, seen.normal, along);
};
const hit = (x?: number, y?: number) => {
  press(x, y);
  return run(0.5);
};
const speedOf = () => Math.max(...room.lumps.map(({ body }) => {
  const { x, y, z } = body.linvel();
  return Math.hypot(x, y, z);
}));

describe("the sculpture", () => {
  it("weighs what solid plaster with a heavy foot weighs", () => {
    expect(room.lumps[0].body.mass()).toBeGreaterThan(48);
    expect(room.lumps[0].body.mass()).toBeLessThan(55);
    expect(room.hammer.mass()).toBeGreaterThan(1.3);
    expect(room.hammer.mass()).toBeLessThan(2);
  });

  it.each([0.75, 0.88, 1, 1.2])("falls from %f m, lands whole and upright, and comes to rest", (height) => {
    room.drop(height);
    const blows = run(3);
    expect(Math.max(...blows.map(({ strength }) => strength))).toBeGreaterThan(0.5);
    expect(room.lumps).toHaveLength(1);
    const { y } = room.lumps[0].body.translation();
    expect(Math.abs(y)).toBeLessThan(0.01);
    expect(room.resting).toBe(true);
  });

  it("falls as fast as anything else", () => {
    room.drop(1);
    const from = room.lumps[0].body.translation().y;
    const speed = -room.lumps[0].body.linvel().y;
    for (let i = 0; i < 12; i++) room.advance(1 / 60);
    const fallen = from - room.lumps[0].body.translation().y;
    expect(Math.abs(fallen - speed * 0.2 - 0.5 * 9.81 * 0.04)).toBeLessThan(0.02);
  });

  it("breaks at the first blow, however soon and restless the mouse is", () => {
    room.drop(1);
    const point = new Vector3(0.3, 0.45, 0.34);
    const restless = () => {
      point.x = 0.3 + Math.random() * 0.02;
      room.poise(point);
    };
    run(0.8, restless);
    expect(room.lumps).toHaveLength(1);
    press();
    run(0.6, restless);
    expect(room.lumps.length).toBeGreaterThan(1);
  });

  it("breaks when it is picked up straight after landing, and dropped", () => {
    room.drop(1);
    run(0.6);
    const top = new Vector3(0, 0.6, 0);
    room.grab(room.lumps[0].body, top);
    run(1.2, () => room.haul(new Vector3(0, 1.5, 0)));
    room.letGo();
    run(1.5);
    expect(room.lumps.length).toBeGreaterThan(1);
  });
});

describe("the hammer", () => {
  it("strikes at the speed of a real swing and knocks pieces off", () => {
    settle();
    let fastest = 0;
    press();
    const blows = run(0.5, () => {
      const { x, y, z } = room.hammer.linvel();
      fastest = Math.max(fastest, Math.hypot(x, y, z));
    });
    expect(fastest).toBeGreaterThan(4);
    expect(fastest).toBeLessThan(11);
    expect(blows.length).toBeGreaterThan(0);
    expect(room.lumps.length).toBeGreaterThan(1);
    // Most of it is still standing.
    const largest = Math.max(...room.lumps.map(({ pieces }) => pieces.length));
    expect(largest).toBeGreaterThan(blueprint.pieces.length * 0.5);
  });

  it("does not send pieces flying faster than the blow", () => {
    let fastest = 0;
    for (const [x, y] of [[0.02, 0.45], [-0.06, 0.38], [0.05, 0.52]]) {
      settle();
      press(x, y);
      run(1.2, () => (fastest = Math.max(fastest, speedOf())));
    }
    expect(fastest).toBeGreaterThan(1);
    expect(fastest).toBeLessThan(13);
  });

  it("barely moves the heavy part when it hits low down", () => {
    settle();
    hit(0.05, 0.1);
    run(1);
    const heavy = [...room.lumps].sort((a, b) => b.body.mass() - a.body.mass())[0];
    const { x, z } = heavy.body.translation();
    expect(Math.hypot(x, z)).toBeLessThan(0.12);
  });

  it("is put down in its place after a blow, standing on its head", () => {
    settle();
    hit(0.02, 0.3);
    run(3);
    const { x, y, z } = room.hammer.translation();
    expect(Math.hypot(x - 0.36, z - 0.2)).toBeLessThan(0.06);
    expect(y).toBeCloseTo(0.06, 1);
  });

  it("rests while it is only held ready, and wakes when the hand moves", () => {
    settle();
    const ready = new Vector3(0.3, 0.45, 0.34);
    room.poise(ready);
    run(2.5);
    expect(room.resting).toBe(true);
    expect(read(room.hammer.translation()).distanceTo(ready)).toBeLessThan(0.02);
    room.poise(new Vector3(-0.3, 0.45, 0.34));
    expect(room.resting).toBe(false);
    run(1);
    expect(room.hammer.translation().x).toBeLessThan(-0.25);
  });

  it("follows up when pressed again in the middle of a swing", () => {
    settle();
    // Every swing starts by lifting the hammer back, fast.
    const swings = (presses: number) => {
      let lifting = false;
      let count = 0;
      const watch = () => {
        const { x, y, z } = room.hammer.linvel();
        const lifts = z > 0 && Math.hypot(x, y, z) > 6;
        if (lifts && !lifting) count++;
        lifting = lifts;
      };
      for (let i = 0; i < presses; i++) {
        press(0.02, 0.3);
        run(0.05, watch);
      }
      run(1.5, watch);
      return count;
    };
    expect(swings(1)).toBe(1);
    // However often it is pressed, only one more blow waits.
    expect(swings(4)).toBe(2);
  });

  it("touches nothing on its way to the spot, even next to a wall", () => {
    room.setWalls({ left: 0.42, right: 0.42, spread: 0.12 });
    settle();
    room.poise(new Vector3(0.4, 0.5, 0.34));
    run(1);
    press(0.08, 0.45);
    expect(run(STRIKE_AT - 0.05)).toEqual([]);
  });

  it("does not tip over something this heavy with one blow", () => {
    for (const [x, y] of [[0.06, 0.52], [0.03, 0.57], [-0.02, 0.55], [0.02, 0.45], [-0.06, 0.4], [0.12, 0.2], [0, 0.3]]) {
      settle();
      hit(x, y);
      run(1.5);
      const [heavy] = [...room.lumps].sort((a, b) => b.body.mass() - a.body.mass());
      const up = new Vector3(0, 1, 0).applyQuaternion(turnOf(heavy.body));
      expect(up.y).toBeGreaterThan(0.97);
    }
  });

  it("wrecks the whole thing after enough blows, and it all comes to rest inside", () => {
    settle();
    for (let i = 0; i < 12; i++) {
      const target = room.nextTarget();
      room.strike(target.point, target.normal, LOOK);
      run(0.8);
    }
    room.letGo();
    run(6);
    expect(room.lumps.length).toBeGreaterThan(25);
    expect(room.lumps.reduce((sum, { pieces }) => sum + pieces.length, 0)).toBe(
      blueprint.pieces.length
    );
    for (const { body } of [...room.lumps, { body: room.hammer }]) {
      const { x, y, z } = body.worldCom();
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(0.7);
      expect(Math.abs(x)).toBeLessThan(1);
      expect(Math.abs(z)).toBeLessThan(0.82);
    }
    expect(room.resting).toBe(true);
  });
});

describe("by hand", () => {
  it("lifts it with some lag, and it breaks when dropped from high up", () => {
    settle();
    const lump = room.lumps[0];
    room.grab(lump.body, new Vector3(0, 0.4, 0.1));
    run(0.05, () => room.haul(new Vector3(0, 1.1, 0.1)));
    expect(lump.body.translation().y).toBeLessThan(0.3);
    run(1.5, () => room.haul(new Vector3(0, 1.1, 0.1)));
    expect(lump.body.translation().y).toBeGreaterThan(0.4);
    room.letGo();
    run(2);
    expect(room.lumps.length).toBeGreaterThan(1);
  });

  it("survives being put down gently", () => {
    settle();
    room.grab(room.lumps[0].body, new Vector3(0, 0.58, 0));
    let y = 0.58;
    run(0.8, () => room.haul(new Vector3(0, (y = Math.min(y + 0.004, 0.68)), 0)));
    run(1.2, () => room.haul(new Vector3(0, (y = Math.max(y - 0.004, 0.56)), 0)));
    room.letGo();
    run(1);
    expect(room.lumps).toHaveLength(1);
  });
});

describe("putting it back together", () => {
  it("brings every piece home and makes it whole again", () => {
    settle();
    hit();
    hit(-0.1, 0.2);
    run(1);
    expect(room.lumps.length).toBeGreaterThan(1);
    room.mend();
    expect(room.mending).toBe(true);
    run(1.2);
    expect(room.mending).toBe(false);
    expect(room.lumps).toHaveLength(1);
    expect(room.lumps[0].pieces).toHaveLength(blueprint.pieces.length);
    run(1);
    expect(room.lumps).toHaveLength(1);
    expect(Math.abs(room.lumps[0].body.translation().y)).toBeLessThan(0.01);
    hit();
    expect(room.lumps.length).toBeGreaterThan(1);
  });
});
