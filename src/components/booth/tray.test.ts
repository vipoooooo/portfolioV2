import { MeshPhysicalMaterial, MeshStandardMaterial, Raycaster, Vector3 } from "three";
import { afterEach, beforeEach, expect, it } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { SIZES } from "./parts";
import { makeTray } from "./tray";

beforeEach(() => stubBrowser());
afterEach(restoreBrowser);

it.each(["wide", "tall"] as const)("hides the strip above the opening of the %s booth", (layout) => {
  const sizes = SIZES[layout];
  const renderer = { localClippingEnabled: false };
  const paper = new MeshStandardMaterial();
  makeTray(renderer, paper, sizes);
  // Without this the renderer pays no attention to where the paper is cut.
  expect(renderer.localClippingEnabled).toBe(true);
  const top = sizes.tray[1] + sizes.mouth[1] / 2;
  const [cut] = paper.clippingPlanes ?? [];
  expect(cut.distanceToPoint(new Vector3(0, top + 0.01, 0))).toBeLessThan(0);
  expect(cut.distanceToPoint(new Vector3(0, top - 0.01, 0))).toBeGreaterThan(0);
});

it("never lets one strip cut through another, also while one falls", () => {
  const sizes = SIZES.tall;
  const { place, strips } = makeTray({ localClippingEnabled: false }, new MeshStandardMaterial(), sizes);
  const paper = { drop: 1, x: 0, lean: 0, depth: 0 };
  const rays = new Raycaster();
  for (const moved of [{ drop: 0.6 }, { drop: 0.8 }, { drop: 0.95 }])
    for (const depth of [0, 1]) {
      place([{ ...paper, ...moved, depth }, { ...paper, depth: 1 - depth }, { ...paper, drop: 0 }]);
      strips.forEach((strip) => strip.updateMatrixWorld());
      const [floor, top] = [sizes.tray[1] - 2, sizes.tray[1] + 2.4];
      for (let y = floor; y < top; y += 0.1) {
        rays.set(new Vector3(sizes.tray[0], y, 5), new Vector3(0, 0, -1));
        const seen = rays.intersectObjects(strips.slice(0, 2), false);
        if (seen.length === 2) expect(seen[0].object, `at ${y}`).toBe(strips[depth]);
      }
    }
});

it("holds a strip up straight, bright and whole, and puts it back as it was", () => {
  const sizes = SIZES.tall;
  const { place, strips } = makeTray({ localClippingEnabled: false }, new MeshPhysicalMaterial({ clearcoat: 0.35 }), sizes);
  const papers = [{ drop: 1, x: 0.24, lean: -0.07, depth: 0 }, ...[1, 2].map((depth) => ({ drop: 0, x: 0, lean: 0, depth }))];
  const [strip] = strips;
  place(papers);
  const home = strip.position.clone();
  const row = new Vector3(1, -9, 6);
  place(papers, [{ way: 1, bright: 1, place: 0, row }, null, null]);
  strip.updateMatrixWorld();
  const points = strip.geometry.getAttribute("position");
  const ends = [0, points.count - 1].map((i) => new Vector3().fromBufferAttribute(points, i).applyMatrix4(strip.matrixWorld));
  expect(ends[0].z).toBeCloseTo(ends[1].z, 1);
  expect((ends[0].y + ends[1].y) / 2).toBeCloseTo(row.y, 1);
  expect(strip.material.emissive.r).toBe(1);
  // The top of the tray cuts nothing off up there.
  expect(strip.material.clippingPlanes![0].distanceToPoint(ends[1])).toBeGreaterThan(0);
  place(papers);
  expect(strip.position).toEqual(home);
  expect(strip.material.emissive.r).toBe(0);
  expect(strip.material.clippingPlanes![0].distanceToPoint(ends[1])).toBeLessThan(0);
});
