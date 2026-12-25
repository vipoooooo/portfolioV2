import { Mesh, MeshLambertMaterial, SpotLight, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import deck from "./deck.json";
import { makeLamps } from "./lamps";
import { VEIL } from "./veil";
import { makeView } from "./view";

const views = [
  { name: "beside each other", width: 972, height: 585, above: 112 },
  { name: "behind each other", width: 335, height: 601, above: 92 },
];

describe.each(views)("the lamps over a player and a crate $name", ({ width, height, above }) => {
  const { camera, layout } = makeView(width, height, above, 78);
  const lamps = makeLamps(layout);
  const lights = lamps.things.filter((thing) => thing instanceof SpotLight);
  /** How far off the middle of the light a point is: 0 there, 1 at its edge. */
  const off = (light: SpotLight, point: Vector3) => {
    const way = light.target.position.clone().sub(light.position);
    return Math.tan(way.angleTo(point.clone().sub(light.position))) / Math.tan(light.angle);
  };

  it("reach every corner of both", () => {
    const [player, crate] = lights;
    const [[dx, dz], [cx, cz]] = [layout.deck, layout.crate];
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        expect(off(player, new Vector3(dx + (x * deck.size[0]) / 2, deck.top, dz + (z * deck.size[1]) / 2))).toBeLessThan(1);
        expect(off(crate, new Vector3(cx + (x * deck.crate[0]) / 2, deck.crate[2], cz + (z * deck.crate[1]) / 2))).toBeLessThan(1);
      }
  });

  it("leave the words in front of the table in the dark", () => {
    // The line under the title starts on the left.
    const at = new Vector3((2 * 40) / width - 1, (2 * 30) / height - 1, 0.5).unproject(camera);
    const way = at.sub(camera.position);
    const point = camera.position.clone().addScaledVector(way, -camera.position.y / way.y);
    for (const light of lights) expect(off(light, point)).toBeGreaterThan(0.8);
  });

  it("only draw the shadows again when something has moved", () => {
    const wanted = () => lights.map(({ shadow }) => shadow.needsUpdate);
    const drawn = () => lights.forEach(({ shadow }) => (shadow.needsUpdate = false));
    drawn();
    lamps.set(0.5, false);
    expect(wanted()).toEqual([true, true]);
    drawn();
    lamps.set(1, false);
    expect(wanted()).toEqual([false, false]);
    lamps.set(1, true);
    expect(wanted()).toEqual([true, true]);
  });

  it("light one table, and stay under the dark of the album view", () => {
    const meshes = lamps.things.filter((thing) => thing instanceof Mesh);
    expect(meshes.filter(({ material }) => material instanceof MeshLambertMaterial)).toHaveLength(1);
    for (const { renderOrder } of meshes) expect(renderOrder).toBeLessThan(VEIL);
  });
});
