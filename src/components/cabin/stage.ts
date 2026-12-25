import { CanvasTexture, Color, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Scene, SRGBColorSpace, Vector3 } from "three";
import { warmUp } from "../shared/warmUp";
import type { Spare } from "../booth/gaze";
import type { Stand, Turning } from "../booth/hall";
import type { LayoutName } from "../booth/parts";
import { makeName } from "./outside";
import { SIZES } from "./parts";
import { makeRoom, type Files } from "./room";
import { makeAtrium } from "./studio";
import { makeView } from "./view";
import { makeOwn, makePrints, makeSoft } from "./wall";

/** The light in the hall around it, by day and at night; see `Evening`. */
export interface Light {
  dark: number;
  lamp: number;
}

/** How the cabin looks at one moment. */
export interface Show {
  /** Where the eye stands; see `STOPS`. */
  stop: number;
  lean: number[];
  flash: number;
  /** The colour of the tubes and of the ring around the tray. */
  tint: Color;
  /** The print: how far it has fallen, how far it leans, how far it sticks outside. */
  drop: number;
  tilt: number;
  kept: number;
  /** How brightly that ring burns; more when something lies in it. */
  ring: number;
}

/** A canvas that is seen as a screen that gives light. */
const makeScreen = ([x, y, z, wide, high, lean]: number[], dots: number) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [dots, Math.round((dots * high) / wide)];
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(wide, high), new MeshBasicMaterial({ map: picture, toneMapped: false }));
  mesh.position.set(x, y, z);
  mesh.rotation.x = lean;
  return { canvas, mesh, renew: () => void (picture.needsUpdate = true), dispose: () => {
    picture.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  } };
};

/** Everything that is seen of the second booth. It keeps no state of its own. */
export const makeStage = ({ renderer, render, refresh }: Stand, files: Files, layout: LayoutName, samples: HTMLCanvasElement[], day: string) => {
  const sizes = SIZES[layout];
  const atrium = makeAtrium(renderer);
  const scene = new Scene();
  scene.environment = atrium.texture;
  const room = makeRoom(files, layout, atrium.texture);
  const { live, touch, eye, back } = sizes;
  const upper = makeScreen([live[0], live[1], back + 0.012, live[2], live[3], 0], layout === "wide" ? 1100 : 900);
  // It lies just above the slant, so that nothing shows through.
  const lower = makeScreen(
    [touch[0], touch[1] + 0.012 * Math.sin(-touch[5]), touch[2] + 0.012 * Math.cos(touch[5]), touch[3], touch[4], touch[5]], 1400
  );
  const lens = new Mesh(
    new PlaneGeometry(eye[2] * 2, eye[2] * 2),
    new MeshPhysicalMaterial({ color: "#07070c", roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4 })
  );
  lens.position.set(eye[0], eye[1], back - 0.03);
  const name = makeName(layout);
  const soft = makeSoft();
  const prints = makePrints(layout, samples, soft, day);
  const own = makeOwn(layout, soft);
  scene.add(room.group, upper.mesh, lower.mesh, lens, ...name.objects, ...prints.objects, ...own.objects);

  const view = makeView(layout);
  let gone = false;
  let size = [1, 1];
  let spare: Spare = { above: 16, below: 16, aside: 16 };

  const set = (show: Show, { dark }: Light, turned: Turning | null) => {
    const frame = view.look(size[0], size[1], spare, show.stop, show.lean, turned);
    const day = 1 - dark;
    // Only what comes from outside fades at night; the cabin has its own light.
    room.materials.steel.envMapIntensity = 0.05 + 0.95 * day;
    prints.material.envMapIntensity = own.material.envMapIntensity = 0.04 + 0.96 * day;
    own.place(show.drop, show.tilt, show.kept);
    room.shine(1 + 1.3 * show.flash - 0.12 * dark, 1 + 0.7 * show.flash, show.ring, show.tint);
    name.glow(dark);
    return frame;
  };

  return {
    scene,
    camera: view.camera,
    upper,
    lower,
    own,
    fit: (width: number, height: number, around: Spare) => {
      size = [width, height];
      spare = around;
    },
    draw: (show: Show, light: Light, turned: Turning | null = null) => {
      render(scene, view.camera, set(show, light, turned), turned);
    },
    /** Points the eye somewhere without drawing, for `onLower`. */
    look: (stop: number) => {
      view.look(size[0], size[1], spare, stop, [0, 0]);
    },
    warm: (night: boolean) =>
      warmUp({
        renderer, scene, camera: () => view.camera, night, show: refresh, gone: () => gone,
        light: (dark, lamp) =>
          void set({ stop: 0, lean: [0, 0], flash: 0, tint: new Color("#ffffff"), drop: 1, tilt: 1, kept: 0, ring: 1 }, { dark, lamp }, null),
      }),
    /** Where a point on the lower screen is in the picture, in pixels. */
    onLower: (u: number, v: number) => {
      const point = new Vector3((u - 0.5) * touch[3], (0.5 - v) * touch[4], 0);
      lower.mesh.updateMatrixWorld();
      point.applyMatrix4(lower.mesh.matrixWorld).project(view.camera);
      return { x: ((point.x + 1) / 2) * size[0], y: ((1 - point.y) / 2) * size[1] };
    },
    dispose: () => {
      gone = true;
      for (const thing of [room, name, prints, own, soft, upper, lower, atrium, lens.geometry, lens.material]) thing.dispose();
    },
  };
};
export type Stage = ReturnType<typeof makeStage>;
