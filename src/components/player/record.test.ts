import type { MeshStandardMaterial } from "three";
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
});
