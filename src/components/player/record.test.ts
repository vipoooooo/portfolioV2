import { Texture, TextureLoader, type MeshStandardMaterial } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeRecord, makeShapes } from "./record";

/** A pen that can do everything and draws nothing. */
const pen: unknown = new Proxy(() => pen, {
  get: (_, name) => (name === "width" ? 100 : name === Symbol.toPrimitive ? () => 0 : pen),
  set: () => true,
});

describe("a cover", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as never);
  });
  afterEach(() => void vi.restoreAllMocks());

  const make = () => {
    const info = { title: "A", artist: "B", paper: "#ffffff", ink: "#000000" };
    const look = makeRecord(info as never, 0, makeShapes(), () => {});
    return { look, materials: look.sleeve.material as MeshStandardMaterial[] };
  };

  it("comes in front of the crate and the player when it is held up", () => {
    const { look, materials } = make();
    look.face(1, 0);
    for (const material of materials) {
      expect(material.polygonOffset).toBe(true);
      expect(material.polygonOffsetUnits).toBeLessThan(-1e6);
    }
  });

  it("stays behind the front of the crate until it is out of it", () => {
    const { look, materials } = make();
    look.face(1, 0);
    look.face(0.4, 0);
    for (const material of materials) expect(material.polygonOffset).toBe(false);
  });

  it("is small on a phone until it is looked at from close by", () => {
    const loads: [string, (picture: Texture) => void][] = [];
    vi.spyOn(TextureLoader.prototype, "load").mockImplementation(((address: string, done: (picture: Texture) => void) => {
      loads.push([address, done]);
    }) as never);
    const info = { title: "A", artist: "B", paper: "#ffffff", ink: "#000000", cover: "https://pictures/a.jpg/600x600bb.jpg" };
    const look = makeRecord(info as never, 0, makeShapes(), () => {}, true);
    expect(loads.map(([address]) => address)).toEqual(["https://pictures/a.jpg/300x300bb.jpg"]);
    look.sharpen();
    look.sharpen();
    expect(loads.map(([address]) => address).slice(1)).toEqual([info.cover]);
    const [small, large] = [new Texture(), new Texture()];
    loads[1][1](large);
    // The small one was slower, and does not take its place.
    loads[0][1](small);
    expect((look.sleeve.material as MeshStandardMaterial[])[4].map).toBe(large);
  });
});
