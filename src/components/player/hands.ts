import { BoxGeometry, Mesh, Plane, Vector3, type Object3D, type Raycaster } from "three";
import type { Machine } from "./machine";
import deck from "./deck.json";
import type { Shelf } from "./shelf";
import type { Layout } from "./view";

/** What can be pushed in. */
export type Key = "start" | "back" | "next";
export const KEYS: Key[] = ["start", "back", "next"];
const SKIPS = ["back", "next"] as const;

/** Everything on the table that someone can touch. */
export type Thing =
  | { kind: "arm" | "disc" | "speed" | "fader" | Key }
  | { kind: "sleeve"; record: number }
  /** The crate as a whole, and which record in it was meant, if any. */
  | { kind: "crate"; record?: number };

const UP = new Vector3(0, 1, 0);
const FRONT = new Vector3(0, 0, 1);

/** Where a ray meets the height `y`, if it does. */
export const onHeight = ({ ray }: Raycaster, y: number) =>
  ray.intersectPlane(new Plane(UP, -y), new Vector3());

/** Finds what is under the pointer. Small parts are easier to hit than they look. */
export const makeHands = (arm: Object3D) => {
  const area = (size: [number, number, number], at: [number, number, number]) => {
    const mesh = new Mesh(new BoxGeometry(...size));
    mesh.position.set(...at);
    return mesh;
  };
  const head = area([0.62, 0.4, 0.95], [0.05, 0, deck.reach - 0.2]);
  const bar = area([0.36, 0.2, 1.5], [0.05, 0, 1.1]);
  const armAreas = [head, bar];
  // It moves with the arm but is never drawn.
  for (const mesh of armAreas) {
    mesh.visible = false;
    arm.add(mesh);
  }
  const within = (point: Vector3 | null, [dx, dz]: number[], [x, y]: number[], wide: number, deep = wide) =>
    !!point && Math.abs(point.x - dx - x) < wide && Math.abs(point.z - dz + y) < deep;

  return {
    find: (rays: Raycaster, layout: Layout, machine: Machine, shelf: Shelf): Thing | null => {
      const top = onHeight(rays, deck.top + 0.05);
      const { deck: at } = layout;
      // The arm rests right behind these two, and is easily touched instead.
      for (const kind of SKIPS)
        if (within(top, at, deck[kind], 0.2, 0.17)) return { kind };
      if (rays.intersectObjects(armAreas).length) return { kind: "arm" };
      if (within(top, at, deck.start, 0.31)) return { kind: "start" };
      if (within(top, at, deck.speed, 0.33)) return { kind: "speed" };
      const [fx, fy, long] = deck.fader;
      if (within(top, at, [fx, fy], 0.24, long / 2 + 0.2)) return { kind: "fader" };
      if (machine.record !== null) {
        const point = onHeight(rays, deck.discTop);
        const { x, z } = shelf.spindle;
        if (point && Math.hypot(point.x - x, point.z - z) < deck.record)
          return { kind: "disc" };
      }
      // A finger is wider than the keys, and there is nothing else near them.
      const middle = (deck.back[0] + deck.next[0]) / 2;
      for (const [i, kind] of SKIPS.entries())
        if (within(top, at, [middle + (i - 0.5) * 0.66, deck.back[1] - 0.1], 0.33, 0.44)) return { kind };
      // The player stands in front of the crate where they overlap.
      if (within(top, at, [0, 0], deck.size[0] / 2, deck.size[1] / 2)) return null;
      const [cx, cz] = layout.crate;
      const [wide, deep, high] = deck.crate;
      const front = rays.ray.intersectPlane(new Plane(FRONT, -(cz + deep / 2)), new Vector3());
      if (front && Math.abs(front.x - cx) < wide / 2 && front.y > 0 && front.y < high)
        return { kind: "crate" };
      const record = shelf.pick(rays.ray);
      return record === null ? null : { kind: "sleeve", record };
    },
    dispose: () => {
      for (const mesh of armAreas) mesh.geometry.dispose();
    },
  };
};
