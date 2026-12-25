import {
  AdditiveBlending,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Texture,
} from "three";
import { paint } from "../player/looks";
import { stamp } from "./looks";
import type { LayoutName, Sizes } from "./parts";

/** What lies on the steel: the letters, and the glow around the four lamps. */
export const makeLetters = (layout: LayoutName, sizes: Sizes) => {
  const { sign, plate } = sizes;
  // Black letters in the sign and in the plate.
  const print = (picture: Texture, [x, y, wide, high]: number[], z: number) => {
    const mesh = new Mesh(
      new PlaneGeometry(wide, high),
      new MeshStandardMaterial({ map: picture, transparent: true, depthWrite: false, roughness: 0.7, envMapIntensity: 0.4 })
    );
    mesh.position.set(x, y, z + 0.0012);
    mesh.receiveShadow = true;
    return mesh;
  };
  const words = [
    print(
      stamp(sign.slice(2), 420, [
        ["PHOTOS", 0.2, 0, 0.42], ["DELIVERED HERE", 0.168, 0, 0.165], ["IN 4 SECONDS", 0.168, 0, -0.07],
      ], [], (pen, unit) => {
        // An arrow, down to the tray.
        const y = 0.23 * unit;
        pen.beginPath();
        pen.rect(-0.075 * unit, y, 0.15 * unit, 0.12 * unit);
        pen.moveTo(-0.17 * unit, y + 0.115 * unit);
        pen.lineTo(0.17 * unit, y + 0.115 * unit);
        pen.lineTo(0, y + 0.27 * unit);
        pen.closePath();
        pen.fill();
      }),
      sign, sizes.signFace
    ),
    print(
      stamp(plate.slice(2), layout === "wide" ? 260 : 340, [
        ...sizes.lamps.map(([x, y], i): [string, number, number, number] =>
          [String(i + 1), 0.15, x - plate[0], y - plate[1] + 0.3]),
        ["PRESS FOR", 0.16, 2 * plate[0] - (sizes.lamps[1][0] + sizes.lamps[2][0]) / 2 - plate[0], 0.12],
        ["4 PHOTOS", 0.16, 2 * plate[0] - (sizes.lamps[1][0] + sizes.lamps[2][0]) / 2 - plate[0], -0.12],
      ], [
        // Whose machine it is, engraved below the four lamps.
        ["VIPHOU", 0.22, (sizes.lamps[1][0] + sizes.lamps[2][0]) / 2 - plate[0], sizes.lamps[0][1] - plate[1] - 0.4],
      ]),
      plate, sizes.face
    ),
  ];

  // Light that a burning lamp throws on the steel around it.
  const halo = paint(128, 128, (pen) => {
    const glow = pen.createRadialGradient(64, 64, 8, 64, 64, 64);
    glow.addColorStop(0, "rgba(255,150,60,0)");
    glow.addColorStop(0.16, "rgba(255,140,50,.12)");
    glow.addColorStop(0.24, "rgba(255,130,40,.5)");
    glow.addColorStop(0.45, "rgba(255,115,28,.17)");
    glow.addColorStop(1, "rgba(255,110,20,0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 128, 128);
  });
  const halos = sizes.lamps.map(([x, y]) => {
    const mesh = new Mesh(
      new PlaneGeometry(0.62, 0.62),
      new MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false })
    );
    mesh.position.set(x, y, sizes.face + 0.09);
    return mesh;
  });

  return {
    objects: [...words, ...halos],
    halos,
    dispose: () => {
      for (const { geometry } of [...words, ...halos]) geometry.dispose();
      for (const { material } of words) {
        material.map?.dispose();
        material.dispose();
      }
      for (const { material } of halos) material.dispose();
      halo.dispose();
    },
  };
};
