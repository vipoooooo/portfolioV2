import {
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  Vector3,
  type Object3D,
  type WebGLRenderer,
} from "three";
import { makeSpotlight, type Spot } from "../shared/spotlight";
import { VEIL } from "./veil";
import type { Layout } from "./view";

/** What lights up in the room: how wide and high, how bright, and where. */
const SHINING: [size: [number, number], tint: string, bright: number, at: [number, number, number]][] = [
  // The shade of the lamp.
  [[3, 3], "#ffe6c4", 8, [2, 13, -9]],
  // A bar far behind, and a window with the night in it.
  [[16, 0.7], "#ffb877", 4, [-2, 3.5, -14]],
  [[1.2, 8], "#9db4d8", 1.2, [14, 5, 1]],
  // Where we stand: only a record that is held up shows it.
  [[14, 6], "#cbc6c0", 5, [0, 11, 11]],
  // The table in front, which the lamp lights up.
  [[12, 3], "#b8aca0", 8, [0, -4, 9]],
];

/**
 * What the player reflects at night. A black machine in a dark room is only seen
 * by the lights that it reflects.
 */
export const makeDarkRoom = (renderer: WebGLRenderer) => {
  const room = new Scene();
  const walls = new Mesh(
    new SphereGeometry(20, 32, 16),
    new MeshBasicMaterial({ color: new Color("#8f9ab0").multiplyScalar(0.045), side: BackSide })
  );
  const lights = SHINING.map(([size, tint, bright, at]) => {
    const mesh = new Mesh(
      new PlaneGeometry(...size),
      new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(bright) })
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    return mesh;
  });
  room.add(walls, ...lights);

  const maker = new PMREMGenerator(renderer);
  const around = maker.fromScene(room, 0.015);
  maker.dispose();
  for (const { geometry, material } of [walls, ...lights]) {
    geometry.dispose();
    material.dispose();
  }
  return around;
};

/**
 * One lamp behind the player, so that it shines in the grooves and along every
 * edge, and one in front of the crate, for the covers.
 */
const spotsFor = ({ beside, deck: [dx, dz], crate: [cx, cz] }: Layout): Record<"deck" | "crate", Spot> => ({
  deck: {
    from: new Vector3(dx + 1.2, 11, dz - (beside ? 3.2 : 1.8)),
    to: new Vector3(dx, 0.4, dz - (beside ? 0.6 : 0.7)),
    // It ends before the words in front.
    radius: 3.55,
    bright: 2.8, haze: 2, soft: 1, tint: "#fff3e4", room: "#54483d",
  },
  crate: {
    from: new Vector3(cx - 1.5, 13, cz + 5.4),
    to: new Vector3(cx, 1.8, cz - 0.6),
    radius: 3.1, bright: 4.6, soft: 1, tint: "#fff6ea",
  },
});

const isTable = (thing: Object3D): thing is Mesh<PlaneGeometry, MeshLambertMaterial> =>
  thing instanceof Mesh && thing.material instanceof MeshLambertMaterial;

/** The lamps for a table that is laid out like this. */
export const makeLamps = (layout: Layout) => {
  const { deck, crate } = spotsFor(layout);
  const lamps = [makeSpotlight(deck), makeSpotlight(crate)];
  const [first, second] = lamps;
  // One table is enough: it takes the light of both lamps. The second shines
  // away from us, so there is nothing to see of it in the air.
  const things: Object3D[] = [...first.things, second.light, second.light.target];
  for (const thing of things) {
    // The light in the air is drawn before the dark of the row comes over it.
    if (thing instanceof Mesh && !isTable(thing)) thing.renderOrder = VEIL - 1;
  }
  for (const { light } of lamps) light.shadow.autoUpdate = false;
  // The row of sleeves would throw a jagged edge.
  second.light.shadow.radius = 8;
  let on = false;
  return {
    things,
    /** From 0, off, to 1. Shadows are only worked out again when something `moves`. */
    set: (lamp: number, moves: boolean) => {
      for (const { light, set } of lamps) {
        set(lamp);
        if (moves || !on) light.shadow.needsUpdate = true;
      }
      on = lamp > 0;
    },
    dispose: () => {
      for (const lamp of lamps) lamp.dispose();
    },
  };
};
export type Lamps = ReturnType<typeof makeLamps>;
