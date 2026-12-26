import {
  Group,
  Mesh,
  NeutralToneMapping,
  PlaneGeometry,
  PointLight,
  Raycaster,
  Scene,
  type Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { letGo } from "../shared/memory";
import { throwShadows } from "../shared/shadows";
import { warmUp } from "../shared/warmUp";
import { makeVeil } from "../player/veil";
import { makeBin } from "./bin";
import { CAN, Carry, HELD, type Mouth, type Spot } from "./carry";
import { makeLetters } from "./letters";
import type { Panel } from "./controls";
import { FIRST } from "./films";
import { makeMirror } from "./mirror";
import { makeModel, type Files } from "./model";
import { makePanel } from "./panel";
import { Lineup, placeInRow } from "./lineup";
import { lineupFor } from "./lineupSize";
import { Stack, type Paper } from "./stack";
import { SHOTS, SIZES, type LayoutName } from "./parts";
import { makeStudio } from "./studio";
import { makeTray } from "./tray";
import { NONE, type Spare } from "./gaze";
import { makeView } from "./view";
import type { Note } from "./words";

/** How the booth looks at one moment. Parts go from 0 to 1. */
export interface Show {
  /** From the camera, 0, to the tray, 1. */
  focus: number;
  /** Where the pointer is, from -1 to 1, to the right and up. */
  lean: number[];
  /** How far the button is pushed in. */
  pressed: number;
  flash: number;
  /** How brightly each of the four lamps burns. */
  lamps: number[];
  /** How bright the picture behind the glass is. */
  live: number;
  /** Why nobody is in it, if so, and how brightly that is written there. */
  note: Note | null;
  noted: number;
  /** The strips in the tray. */
  papers: Paper[];
  /** Those that are held up in the dark. */
  lineup: Pick<Lineup, "at" | "dark" | "slots">;
  /** The one that someone took out of the tray, and the trash can. */
  carry: Pick<Carry, "slot" | "x" | "y" | "lean" | "way" | "glow" | "up" | "lid">;
  /** The number that is counted, or 0. */
  count: number;
  /** The dial, and the buttons beside the big one. */
  panel: Panel;
}

export const AT_REST: Show = {
  focus: 0, lean: [0, 0], pressed: 0, flash: 0, lamps: Array(SHOTS).fill(0), live: 0, note: null, noted: 0, papers: new Stack().papers, count: 0,
  lineup: new Lineup(), carry: new Carry(), panel: { knob: 0, pushed: {}, save: 0 },
};

/** The light in the room; see `Evening`. */
export interface Light {
  dark: number;
  lamp: number;
}
const DAY: Light = { dark: 0, lamp: 0 };
/** All that can be seen at some time, to get it ready before. */
const EVERYTHING: Show = { ...AT_REST, lamps: Array(SHOTS).fill(1), count: 3,
  papers: AT_REST.papers.map((paper, depth) => ({ ...paper, drop: 1, depth })),
  panel: { ...AT_REST.panel, save: 1 }, lineup: { slots: [], at: () => null, dark: 1 },
  carry: { ...new Carry(), glow: [1, 1, 1], up: 1 } };

const TRAVEL = 0.075;

/** Everything that is seen. It keeps no state of its own but the picture. */
export const makeStage = (canvas: HTMLCanvasElement, files: Files, layout: LayoutName) => {
  const sizes = SIZES[layout];
  const { window: pane, opening } = sizes;
  let shadows = "";
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  throwShadows(renderer);
  // Only drawn again when something that throws a shadow has moved.
  renderer.shadowMap.autoUpdate = false;
  let gone = false;
  const scene = new Scene();
  const studio = makeStudio(renderer);
  scene.environment = studio.hall;
  const model = makeModel(files, studio, sizes);
  const { materials, behind } = model;
  const mirror = makeMirror(behind, opening);

  /** Holds a part that was modelled around its own middle. */
  const hold = (thing: Object3D, x: number, y: number, z: number) => {
    const holder = new Group();
    holder.add(thing);
    holder.position.set(x, y, z);
    return holder;
  };
  const button = hold(model.button, sizes.button[0], sizes.button[1], sizes.face);
  const lamps = sizes.lamps.map(([x, y], i) => hold(model.lamps[i], x, y, sizes.face));

  const letters = makeLetters(layout, sizes);
  const panel = makePanel(layout, materials);
  const glass = new Mesh(new PlaneGeometry(opening[0], opening[1]), materials.glass);
  glass.position.set(pane[0], pane[1], sizes.glass);

  // The strip comes through the top of the tray, and what is higher is cut off.
  const tray = makeTray(renderer, materials.photo, sizes);

  // Only where strips are dragged.
  const bin = layout === "wide" ? makeBin(materials) : null;

  // Dark over everything while the strips are held up.
  const veil = makeVeil();

  // The light of the flash itself, on the wall and in the tray.
  const burst = new PointLight("#fff3df", 0, 0, 1.2);
  // Above the glass, where the eye does not find it as a white dot.
  burst.position.set(pane[0], pane[1] + pane[3] * 0.75, 3.6);
  const { key } = studio;
  scene.add(
    model.mesh, model.booth, model.flash, button, ...lamps, ...letters.objects, ...panel.objects, glass, ...tray.objects, ...(bin?.objects ?? []), veil, burst, ...studio.lights
  );
  key.shadow.camera.near = 6;
  key.shadow.camera.far = 40;

  panel.setFilm(FIRST);
  const view = makeView(layout);
  const rays = new Raycaster();
  /** Of the picture, and of the canvas, which is larger while the card grows. */
  let size = [1, 1];
  let whole = size;
  let sides = NONE;
  let fitted = "";
  let spare: Spare = { above: 16, below: 16, aside: 16 };
  /** What is seen of the wall. */
  let seen = { x: 0, y: 0, wide: 1, high: 1 };
  /** Bottom left in the picture, wherever the eye is. */
  const mouth = (): Mouth => {
    const { x, y, z } = view.camera.position;
    const part = HELD / z;
    const [left, low] = [seen.x - seen.wide / 2, seen.y - seen.high / 2];
    return { x: left + (x - left) * part + CAN.r + 0.82, y: low + (y - low) * part + CAN.high - 0.06 };
  };

  /** Puts everything in its place, and the light on it. */
  const set = (show: Show, { dark, lamp }: Light) => {
    const frame = view.look(size[0], size[1], spare, show.focus, show.lean, sides);
    const { x, y, wide, high } = frame;
    seen = frame;
    model.seen.set(x, y, wide, high);
    const day = 1 - dark;
    /** At night a little is left of everything, or it would be a hole. */
    const left = (little: number) => little + (1 - little) * day;
    model.day.value = left(0.04);
    scene.environmentIntensity = left(0.05);
    materials.chrome.envMapIntensity = left(0.3);
    materials.lip.envMapIntensity = 1.5 * left(0.4);
    materials.button.envMapIntensity = left(0.24);
    // The lamp in the hallway stays where it is, seen from each stop.
    key.position.set(x - 7.5, y + 9, 17);
    key.target.position.set(x, y - 0.6, 0);
    key.intensity = 1.5 * left(0.025);
    studio.shine(lamp, [x, y], [wide, high]);

    button.position.z = sizes.face - TRAVEL * show.pressed;
    show.lamps.forEach((bright, i) => {
      model.light(i, bright);
      letters.halos[i].material.opacity = bright * (1 + 0.5 * dark);
    });
    materials.frost.emissiveIntensity = 0.3 * left(0.2) + (3 + 1.5 * dark) * show.flash;
    burst.intensity = (26 + 12 * dark) * show.flash;

    mirror.set(show);
    panel.set({ ...show.panel, pushed: { ...show.panel.pushed, button: show.pressed } }, dark);
    const { lineup } = show;
    veil.visible = lineup.dark > 0;
    veil.material.uniforms.strong.value = lineup.dark;
    tray.place(show.papers, show.papers.map((_, slot) => {
      const held = lineup.at(slot);
      return held && { ...held, row: placeInRow(view.camera, frame, size[0], size[1], lineup.slots.length, held.place) };
    }), show.carry);
    bin?.place(mouth(), show.carry.up, show.carry.lid, dark);
    const now = [x, y, wide, show.pressed, lamp > 0, show.panel.knob, ...Object.values(show.panel.pushed)].join();
    if (now !== shadows) renderer.shadowMap.needsUpdate = true;
    shadows = now;
  };

  return {
    camera: view.camera,
    /** What can be touched, for finding it under a finger. */
    button: button as Object3D,
    strips: tray.strips as Object3D[],
    fit: (width: number, height: number, room: Spare, outside = NONE) => {
      spare = room;
      sides = outside;
      whole = [width, height];
      size = [Math.max(width - sides.left - sides.right, 1), Math.max(height - sides.above - sides.below, 1)];
      const now = [width, height, window.devicePixelRatio].join();
      if (now === fitted) return;
      fitted = now;
      veil.material.uniforms.aspect.value = width / height;
      veil.material.uniforms.middle.value = 1 - (2 * lineupFor(width, height, 1).middle) / height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
    },
    /** Gets day and night ready; `show` draws the real picture. */
    warm: (night: boolean, show: () => void) =>
      warmUp({
        renderer, scene, camera: () => view.camera, night, show,
        light: (dark, lamp) => set(EVERYTHING, { dark, lamp }),
        gone: () => gone,
      }),
    /** Points the eye somewhere without drawing, for `onPicture`. */
    look: (focus: number) => {
      view.look(size[0], size[1], spare, focus, [0, 0], sides);
    },
    /** So many pixels it is from the camera to the tray. */
    travel: () => view.travel(size[0], size[1], spare),
    /** Where a point is in the picture, in pixels. */
    onPicture: (point: Vector3) => {
      const at = point.clone().project(view.camera);
      return { x: ((at.x + 1) / 2) * whole[0], y: ((1 - at.y) / 2) * whole[1] };
    },
    mouth,
    /** Where a finger is in the plane that strips are held in. `at` goes from -1 to 1. */
    inHand: (at: Vector2): Spot => {
      rays.setFromCamera(at, view.camera);
      const { origin, direction } = rays.ray;
      const far = (HELD - origin.z) / direction.z;
      return { x: origin.x + direction.x * far, y: origin.y + direction.y * far };
    },
    /** Loads another film: for the glass, and for the label below the dial. */
    setFilm: (film: number) => {
      mirror.setFilm(film);
      panel.setFilm(film);
    },
    /** What the sign says. */
    say: panel.say,
    showLive: mirror.show,
    setLight: mirror.setLight,
    printStrip: tray.print,
    draw: (show: Show, light: Light = DAY) => {
      set(show, light);
      renderer.render(scene, view.camera);
    },
    dispose: () => {
      gone = true;
      bin?.dispose();
      for (const thing of [model, mirror, letters, panel, tray, veil.geometry, veil.material, glass.geometry, model.mesh.geometry, model.mesh.material, studio])
        thing.dispose();
      letGo(renderer);
    },
  };
};
export type Stage = ReturnType<typeof makeStage>;
