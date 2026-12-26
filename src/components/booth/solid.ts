import {
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { paint } from "../player/looks";
import { stamp } from "./looks";
import type { Materials } from "./model";
import { nearRoom } from "./shaders";

/** A rectangle with round corners, around its middle. */
const box = (wide: number, high: number, round: number) => {
  const [a, b, turn] = [wide / 2 - round, high / 2 - round, Math.PI / 2];
  return new Shape()
    .absarc(a, b, round, 0, turn, false)
    .absarc(-a, b, round, turn, 2 * turn, false)
    .absarc(-a, -b, round, 2 * turn, 3 * turn, false)
    .absarc(a, -b, round, 3 * turn, 4 * turn, false) as Shape;
};
const disc = (r: number) => new Shape().absarc(0, 0, r, 0, 2 * Math.PI, false) as Shape;

/** How high a small button stands out, and how far it can be pushed in. */
const TALL = 0.075;
export const PUSH = 0.05;

/** Makes the parts that were added later, in the steel of the machine. */
export const makeKit = ({ plate: from, chrome, screw: screws }: Materials) => {
  const things = new Set<{ dispose: () => void }>();
  const keep = <T extends { dispose: () => void }>(thing: T) => {
    things.add(thing);
    return thing;
  };
  // They are far from the lamp at night, so they get a little light of their own.
  const glow = { emissive: "#ffdfb4", emissiveMap: from.map, emissiveIntensity: 0 };
  const brushed = { map: from.map, roughnessMap: from.roughnessMap, normalMap: from.normalMap, normalScale: from.normalScale };
  const materials = {
    boards: keep(nearRoom(new MeshPhysicalMaterial({
      color: "#aaa59e", metalness: 1, roughness: 0.52, anisotropy: 0.6, anisotropyRotation: Math.PI / 2, ...brushed, ...glow,
    }), 0.03)),
    rim: keep(nearRoom(new MeshStandardMaterial({ color: "#d9d4cc", metalness: 1, roughness: 0.22, envMap: chrome.envMap }))),
    steel: keep(nearRoom(new MeshStandardMaterial({ color: "#dcd7d0", metalness: 1, roughness: 0.3 }), 0.05)),
    black: keep(new MeshStandardMaterial({ color: "#0d0b0a", roughness: 0.55, metalness: 0.3 })),
  };

  const put = <M extends Material>(shape: BufferGeometry, material: M, x: number, y: number, z: number, shadow = false) => {
    const mesh = new Mesh(keep(shape), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    return mesh;
  };
  /** A flat piece with soft edges. */
  const slab = (shape: Shape, deep: number, edge: number) =>
    new ExtrudeGeometry(shape, {
      depth: deep - edge, bevelSize: edge, bevelOffset: -edge, bevelThickness: edge, bevelSegments: 4, curveSegments: 14,
    });
  /** A thin frame around a hole. */
  const frame = (outside: Shape, inside: Shape) => {
    outside.holes.push(inside);
    return new ExtrudeGeometry(outside, { depth: 0.018, bevelSize: 0.01, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 24 });
  };

  const makeScrew = (x: number, y: number, z: number, turn: number) => {
    const screw = new Group();
    const head = put(new CylinderGeometry(0.075, 0.085, 0.03, 32), screws, 0, 0, 0.012, true);
    head.rotation.x = Math.PI / 2;
    screw.add(head, ...[[0.1, 0.018], [0.018, 0.1]].map(([w, h]) => put(new PlaneGeometry(w, h), materials.black, 0, 0, 0.0285)));
    screw.position.set(x, y, z);
    screw.rotation.z = turn;
    return screw;
  };

  return {
    ...materials,
    keep,
    put,
    slab,
    box,
    disc,
    window: (wide: number, high: number, round: number, edge = 0.05) =>
      frame(box(wide + 2 * edge, high + 2 * edge, round + edge), box(wide, high, round)),
    /** A steel plate on the wall, with its screws. */
    board: ([x, y, wide, high]: number[], count: number, deep: number): Object3D[] => {
      const spots = [[-1, 1], [1, 1], [-1, -1], [1, -1]].slice(0, count);
      const up = count === 4 ? high / 2 - 0.17 : 0;
      return [
        put(slab(box(wide, high, 0.05), deep, 0.014), materials.boards, x, y, 0, true),
        ...spots.map(([a, b], i) => makeScrew(x + a * (wide / 2 - 0.17), y + b * up, deep, 0.4 + i * 1.1)),
      ];
    },
    /** Black letters. `x` is where they begin, or their middle. */
    letters: (text: string, size: number, x: number, y: number, z: number, { left = false } = {}) => {
      const wide = text.length * size * 0.95 + 0.1;
      const line: [string, number, number, number, CanvasTextAlign] = [text, size, left ? -wide / 2 : 0, 0, left ? "left" : "center"];
      const picture = keep(stamp([wide, size * 2], 480, [line]));
      const material = keep(new MeshStandardMaterial({ map: picture, transparent: true, depthWrite: false, roughness: 0.7, envMapIntensity: 0.4 }));
      return put(new PlaneGeometry(wide, size * 2), material, left ? x + wide / 2 : x, y, z + 0.0014);
    },
    /** Quiet letters on the red wall itself, as if they had faded there. */
    painted: (text: string, size: number, x: number, y: number, strong: number) => {
      const [wide, high, sharp] = [text.length * size * 0.7, size * 2, 480];
      const picture = keep(paint(wide * sharp, high * sharp, (pen) => {
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.font = `400 ${size * sharp}px "Funnel Display", Inter, sans-serif`;
        pen.letterSpacing = `${size * 0.03 * sharp}px`;
        pen.fillStyle = "#ffc9b0";
        pen.fillText(text, (wide * sharp) / 2, (high * sharp) / 2);
      }));
      const faded = keep(new MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false, opacity: strong }));
      return put(new PlaneGeometry(wide, high), faded, x, y, 0.004);
    },
    /** A small round button in a ring. `top` is the part that moves. */
    knob: (x: number, y: number, z: number, r: number, material: Material) => {
      const seat = put(new CircleGeometry(r * 1.2, 48), materials.black, x, y, z + 0.002);
      const collar = put(frame(disc(r * 1.38), disc(r * 1.12)), materials.rim, x, y, z, true);
      const top = new Group();
      const side = put(new CylinderGeometry(r, r, TALL, 48, 1, true), material, 0, 0, TALL / 2, true);
      // The upper part of a larger ball, just as wide as the button.
      const [ball, open] = [r * 1.6, Math.asin(1 / 1.6)];
      const dome = put(new SphereGeometry(ball, 48, 24, 0, 2 * Math.PI, 0, open), material, 0, 0, TALL - ball * Math.cos(open), true);
      side.rotation.x = dome.rotation.x = Math.PI / 2;
      top.add(side, dome);
      top.position.set(x, y, z);
      return { still: [seat, collar], top };
    },
    dispose: () => {
      for (const thing of things) thing.dispose();
    },
  };
};
export type Kit = ReturnType<typeof makeKit>;
