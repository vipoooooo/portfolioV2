import { CylinderGeometry, DoubleSide, Group, LatheGeometry, MeshBasicMaterial, PlaneGeometry, PointLight, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { paint } from "../player/looks";
import { CAN, HELD, type Mouth } from "./carry";
import type { Materials } from "./model";
import { makeKit } from "./solid";

/** How many folds there are around it, and how deep they are. */
const FOLDS = 30;
const DEEP = 0.035;
/** How far the lid tips over its left edge. */
const TIPS = 1.75;

/** A small steel trash can with a lid. It stands in front of the wall, for as long as someone holds a strip. */
export const makeBin = (materials: Materials) => {
  const kit = makeKit(materials);
  const { put, keep } = kit;
  const { r, high } = CAN;
  const foot = r * 0.82;

  const side = new CylinderGeometry(r, foot, high, FOLDS * 8, 1, true);
  const points = side.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const [x, z] = [points.getX(i), points.getZ(i)];
    const fold = 1 + (DEEP * Math.cos(Math.atan2(z, x) * FOLDS)) / r;
    points.setXYZ(i, x * fold, points.getY(i), z * fold);
  }
  side.computeVertexNormals();
  const inside = keep(kit.black.clone());
  inside.side = DoubleSide;

  const rim = put(new TorusGeometry(r + 0.02, 0.045, 14, 72), kit.rim, 0, 0, 0);
  const band = put(new TorusGeometry(foot + 0.03, 0.04, 14, 72), kit.rim, 0, -high + 0.04, 0);
  rim.rotation.x = band.rotation.x = Math.PI / 2;

  // The lid turns around its left edge.
  const lid = new Group();
  const dome = new LatheGeometry([[0, 0.3], [0.25, 0.29], [0.5, 0.24], [0.72, 0.15], [r - 0.02, 0.06], [r + 0.05, 0.05], [r + 0.06, -0.05]].map(([x, y]) => new Vector2(x, y)).reverse(), 72);
  const under = put(new SphereGeometry(r, 48, 8, 0, 2 * Math.PI, 0, 0.3), inside, 0, -r + 0.14, 0);
  under.scale.set(3, 1, 3);
  const grip = put(new TorusGeometry(0.15, 0.036, 12, 32, Math.PI), kit.rim, 0, 0.28, 0);
  const cover = new Group();
  cover.add(put(dome, kit.steel, 0, 0, 0), under, grip);
  cover.position.x = r;
  lid.position.set(-r, 0.05, 0);
  lid.add(cover);

  // Its soft shade on whatever is behind it.
  const blur = keep(paint(128, 128, (pen) => {
    pen.shadowBlur = 26;
    pen.shadowColor = pen.fillStyle = "rgba(10,5,4,.7)";
    pen.fillRect(34, 34, 60, 94);
  }));
  const shade = put(new PlaneGeometry(4 * r, 1.5 * high), keep(new MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false })), 0.1, -high * 0.5, -HELD + 0.62);
  shade.receiveShadow = false;

  const can = new Group();
  can.add(shade, put(side, kit.steel, 0, -high / 2, 0), put(new CylinderGeometry(r - 0.05, foot - 0.05, high, 48, 1, true), inside, 0, -high / 2, 0), rim, band, lid);
  can.visible = false;
  // At night the light of the machine does not reach so far.
  const lamp = new PointLight("#ffe2bd", 0, 0, 1.5);

  return {
    objects: [can, lamp],
    /** `up` is how far it has come up from below, and `open` how far the lid is open. */
    place: ({ x, y }: Mouth, up: number, open: number, dark: number) => {
      can.visible = up > 0;
      can.position.set(x, y - (1 - up) * (high + 0.9), HELD);
      lamp.position.set(x + 1.6, y + 2.4, HELD + 4.2);
      lamp.intensity = 24 * up * dark;
      lid.rotation.z = TIPS * open;
    },
    dispose: kit.dispose,
  };
};
