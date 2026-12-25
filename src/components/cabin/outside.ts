import { AdditiveBlending, NormalBlending, CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Texture } from "three";
import type { LayoutName } from "../booth/parts";
import { SIZES } from "./parts";

const NAME = "VIPHOU";

export const sheet = (width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  const pen = canvas.getContext("2d");
  if (pen) draw(pen);
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
};

/**
 * Whose cabin it is: letters cut through the steel, with a lamp behind them.
 * They run down beside the door, or lie above it where there is no room.
 */
export const makeName = (layout: LayoutName) => {
  const { door, top } = SIZES[layout];
  const [long, high] = layout === "wide" ? [7.6, 1.55] : [4.1, 0.86];
  const one = 1400 / long;
  // Room around the letters for their glow.
  const edge = high * 0.75;
  const size = [Math.round((long + 2 * edge) * one), Math.round((high + 2 * edge) * one)] as const;
  const write = (pen: CanvasRenderingContext2D, ink: string) => {
    pen.font = `800 ${high * 1.36 * one}px Inter, sans-serif`;
    pen.textBaseline = "alphabetic";
    pen.textAlign = "center";
    pen.letterSpacing = `${high * 0.02 * one}px`;
    const wide = pen.measureText(NAME).width;
    pen.save();
    pen.translate(size[0] / 2, size[1] / 2 + (high * one) / 2);
    pen.scale((long * one) / wide, 1);
    pen.fillStyle = ink;
    pen.fillText(NAME, 0, 0);
    pen.restore();
  };
  const letters = sheet(...size, (pen) => {
    // The cut edge of the steel, seen from a little above.
    pen.save();
    pen.translate(0, -one * 0.02);
    write(pen, "rgb(60 40 18 / 0.9)");
    pen.restore();
    write(pen, "#fff6dc");
  });
  const halo = sheet(size[0] / 4, size[1] / 4, (pen) => {
    pen.fillStyle = "#000000";
    pen.fillRect(0, 0, size[0], size[1]);
    pen.scale(0.25, 0.25);
    // Not every browser can blur a drawing, but all can blur its shadow.
    for (const [blur, ink] of [[high * 0.6, "rgb(255 214 140 / 0.55)"], [high * 0.18, "rgb(255 232 180 / 0.6)"]] as const) {
      pen.shadowColor = ink;
      pen.shadowBlur = (blur * one) / 4;
      pen.shadowOffsetY = size[1] / 2;
      pen.save();
      pen.translate(0, -size[1] * 2);
      pen.shadowOffsetY = (size[1] * 2) / 4;
      write(pen, "#ffffff");
      pen.restore();
    }
  });
  const make = (map: Texture, glow: boolean) =>
    new Mesh(
      new PlaneGeometry(long + 2 * edge, high + 2 * edge),
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, blending: glow ? AdditiveBlending : NormalBlending })
    );
  const [light, around] = [make(letters, false), make(halo, true)];
  for (const [i, mesh] of [around, light].entries()) {
    if (layout === "wide") {
      mesh.position.set(door + 2.15, -0.35, 0.004 + i * 0.004);
      mesh.rotation.z = -Math.PI / 2;
    } else mesh.position.set(0, top + 0.86, 0.004 + i * 0.004);
    mesh.renderOrder = 1 + i;
  }
  return {
    objects: [around, light],
    /** `bright` is 1 by day; at night the lamp seems much stronger. */
    glow: (dark: number) => {
      around.material.opacity = 0.35 + 0.65 * dark;
    },
    dispose: () => {
      for (const { geometry, material } of [light, around]) {
        geometry.dispose();
        material.map?.dispose();
        material.dispose();
      }
    },
  };
};


