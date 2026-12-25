// @vitest-environment node
import {
  AmbientLight, DirectionalLight, HemisphereLight, Mesh, SpotLight, Vector3, type ShadowMaterial,
} from "three";
import { describe, expect, it } from "vitest";
import { LAMP, makeLighting } from "./lighting";
import { makeMotes, scatter } from "./motes";
import { makeView } from "./view";

const parts = () => {
  const lighting = makeLighting();
  const [key, rim] = lighting.objects.filter((thing) => thing instanceof DirectionalLight);
  const find = <T>(kind: abstract new (...values: never[]) => T) =>
    lighting.objects.find((thing) => thing instanceof kind) as T;
  return {
    lighting, key, rim,
    sky: find(HemisphereLight), ambient: find(AmbientLight), lamp: find(SpotLight),
    ground: find(Mesh) as Mesh<Mesh["geometry"], ShadowMaterial>,
  };
};

/** How far a point is from the middle of the beam: 1 is the edge of the light. */
const outward = (x: number, y: number, z: number) => {
  const beam = LAMP.to.clone().sub(LAMP.from);
  const angle = new Vector3(x, y, z).sub(LAMP.from).angleTo(beam);
  return angle / Math.atan(LAMP.radius / beam.length());
};

describe("the light in the room", () => {
  it("is by day what it always was, also after a night", () => {
    const { lighting, key, rim, sky, ambient, lamp, ground } = parts();
    lighting.set(1, 1);
    lighting.set(0, 0);
    expect([key, rim, sky, ambient].map(({ intensity }) => intensity)).toEqual([2.6, 0.5, 1.1, 0.25]);
    expect(rim.position.toArray()).toEqual([3, 1.5, -2]);
    expect(rim.color.getHexString()).toBe("fff6e8");
    expect([sky.color, sky.groundColor].map((tint) => tint.getHexString())).toEqual(["ffffff", "cfc9bd"]);
    expect(ground.material.opacity).toBe(0.24);
    expect(key.shadow.autoUpdate && ground.visible).toBe(true);
    expect(lamp.visible).toBe(false);
  });

  it("is only the lamp at night, and what little is left of the room", () => {
    const { lighting, key, sky, ambient, lamp, ground } = parts();
    lighting.set(1, 1);
    expect(key.intensity).toBe(0);
    expect(sky.intensity + ambient.intensity).toBeGreaterThan(0);
    expect(sky.intensity + ambient.intensity).toBeLessThan(lamp.intensity / 10);
    // One shadow at a time: the day's is not worked out in the dark.
    expect(key.shadow.autoUpdate || ground.visible).toBe(false);
    expect(lamp.visible && lamp.castShadow).toBe(true);
  });

  it("falls on the whole statue, from the crown to the foot", () => {
    const full = 1 - LAMP.soft!;
    expect(outward(0, 0.5, 0.08)).toBeLessThan(full);
    for (const [x, y] of [[0, 0.72], [-0.22, 0.3], [0.22, 0.3], [-0.14, 0], [0.14, 0]])
      expect(outward(x, y, 0)).toBeLessThan(0.95);
  });

  it("lands in a circle that fits in a wide picture", () => {
    const { walls } = makeView(972, 568);
    for (const x of [-walls.left, walls.right]) expect(outward(x, 0, 0)).toBeGreaterThan(1);
  });

  it("opens the eyes: from the front, and not from too high", () => {
    const { lighting, rim } = parts();
    lighting.set(1, 1);
    const { x, y, z } = LAMP.from.clone().sub(new Vector3(0, 0.5, 0)).normalize();
    expect(z).toBeGreaterThan(0.4);
    expect((Math.asin(y) * 180) / Math.PI).toBeLessThan(50);
    // The cool light comes from behind, on the other side.
    expect(rim.position.z).toBeLessThan(0);
    expect(rim.position.x * x).toBeLessThan(0);
  });
});

describe("the dust in the beam", () => {
  it("hangs inside the light", () => {
    const places = scatter(LAMP);
    for (let i = 0; i < places.length; i += 3)
      expect(outward(places[i], places[i + 1], places[i + 2])).toBeLessThan(1);
  });

  it("is stirred up by a blow and comes to rest, and is not there by day", () => {
    const motes = makeMotes(LAMP);
    motes.light(1);
    expect(motes.resting).toBe(true);
    motes.stir(1);
    expect(motes.resting).toBe(false);
    for (let t = 0; t < 4; t += 1 / 60) motes.step(1 / 60);
    expect(motes.resting).toBe(true);
    motes.stir(1);
    motes.light(0);
    expect(motes.points.visible).toBe(false);
    expect(motes.resting).toBe(true);
  });
});
