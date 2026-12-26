import {
  Color,
  DoubleSide,
  Mesh,
  NeutralToneMapping,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
  type PerspectiveCamera,
} from "three";
import { letGo } from "../shared/memory";
import type { RecordInfo } from "../../data/records.data";
import { NARROW } from "../../theme/tokens";
import { warmUp } from "../shared/warmUp";
import { throwShadows } from "../shared/shadows";
import { peekPose, type Row } from "./row";
import { rowFor } from "./rowSize";
import deck from "./deck.json";
import { KEYS, type Key } from "./hands";
import { makeDarkRoom, makeLamps, type Lamps } from "./lamps";
import type { Machine } from "./machine";
import { makeModel, type Files } from "./model";
import { makePrints } from "./prints";
import { makeRecord, makeShapes } from "./record";
import type { Shelf } from "./shelf";
import { makeStudio } from "./studio";
import { makeVeil } from "./veil";
import { makeView, type Layout } from "./view";

/** How far the front of the arm comes up, in radians. */
const LIFT = 0.06;
/** No record is perfectly flat; the light shows it. */
const WARP = 0.0028;
/** What is left of the light in the room at night. */
const NIGHT = 0.03;
/** At night the little lamp never goes out completely. */
const STANDBY = 0.5;
/** How dark the shadow on the table is by day. */
const SHADOW = 0.17;
/** The soft shade on the table, by day and at night. */
const SHADE = { day: new Color("#2a2520"), night: new Color("#050403") };
/** The knob points at 33 or 45. */
const KNOB = 0.62;
const UP = new Vector3(0, 1, 0);
const calm = (t: number) => t * t * (3 - 2 * t);

export interface Show {
  machine: Machine;
  shelf: Shelf;
  row: Row;
  volume: number;
  /** Playing, or about to while a record is changed. */
  on: boolean;
  /** How bright the lights are, from 0 to 1. */
  power: number;
  /** How far each key is pushed in, from 0 to 1. */
  pressed: Record<Key, number>;
  /** Where the speed knob is on its way to, from -1, 45, to 1, 33. */
  knob: number;
  /** How dark the room is, and how bright the spotlights, from 0 to 1. */
  dark: number;
  lamp: number;
}

/** Everything that is seen. It keeps no state of its own but the picture. */
export const makeStage = (
  canvas: HTMLCanvasElement,
  files: Files,
  records: RecordInfo[],
  onPicture: () => void
) => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  throwShadows(renderer);
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const studio = makeStudio(renderer);
  const darkRoom = makeDarkRoom(renderer);
  const day = { key: studio.key.intensity, fill: studio.fill.intensity };
  const model = makeModel(files);
  const { part, materials } = model;
  const prints = makePrints();
  const shapes = makeShapes();
  const looks = records.map((info, i) => makeRecord(info, i, shapes, onPicture, window.innerWidth <= NARROW));
  const ground = new Mesh(
    new PlaneGeometry(60, 40),
    new ShadowMaterial({ opacity: SHADOW, depthWrite: false })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  // The little lamp warms the edge of the platter next to it.
  const lamp = new PointLight("#ff9a5c", 0, 1.3, 1.6);
  const veil = makeVeil();
  const player = Object.values(part).filter((thing) => thing !== part.crate);
  const homes = new Map(
    [...player, ...prints.objects].map((thing) => [thing, thing.position.clone()])
  );
  part.arm.rotation.order = part.yoke.rotation.order = "YXZ";
  scene.add(
    ...studio.lights, lamp, veil, ground, model.deckFloor, model.crateFloor, part.crate,
    ...player, ...prints.objects, ...looks.flatMap(({ disc, sleeve }) => [disc, sleeve])
  );

  let camera: PerspectiveCamera;
  let layout: Layout;
  const tilt = new Quaternion();
  const turned = new Quaternion();
  const leaning = new Vector3();

  let lamps: Lamps | null = null;
  let gone = false;
  /** Where everything was that throws a shadow, when it last was drawn. */
  let before = "";
  /** How bright the little lamp on the player is by itself. */
  let standby = 0;
  const light = (dark: number, lamp: number, moves = true) => {
    const left = 1 - dark;
    // First the reflections of the day fade, and then those of the night appear.
    const half = Math.abs(1 - 2 * dark);
    scene.environment = dark < 0.5 ? studio.reflections : darkRoom.texture;
    scene.environmentIntensity = dark < 0.5 ? half : half * (NIGHT + (1 - NIGHT) * lamp);
    studio.key.intensity = day.key * left;
    studio.fill.intensity = day.fill * (NIGHT + (1 - NIGHT) * left);
    // Nobody sees this shadow at night, so it is not drawn again until morning.
    studio.key.shadow.autoUpdate = left > 0;
    ground.material.opacity = SHADOW * left;
    for (const floor of [model.deckFloor, model.crateFloor])
      floor.material.color.lerpColors(SHADE.day, SHADE.night, dark);
    materials.mark.emissiveIntensity = 0.25 * Math.max(left, 0.3);
    prints.light(Math.max(left, 0.8 * lamp, NIGHT));
    // The player is open underneath, and a lamp from the side would shine through.
    for (const material of Object.values(materials)) material.shadowSide = lamp ? DoubleSide : null;
    lamps?.set(lamp, moves);
    standby = STANDBY * lamp;
  };

  return {
    arm: part.arm,
    get camera() {
      return camera;
    },
    /** `above` and `below` stay free for words, in pixels. */
    fit: (width: number, height: number, above: number, below: number) => {
      ({ camera, layout } = makeView(width, height, above, below));
      veil.material.uniforms.aspect.value = width / height;
      veil.material.uniforms.middle.value = 1 - (2 * rowFor(width, height).middle) / height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      const [dx, dz] = layout.deck;
      const [cx, cz] = layout.crate;
      for (const [thing, home] of homes)
        thing.position.set(home.x + dx, home.y, home.z + dz);
      part.crate.position.set(cx, 0, cz);
      model.deckFloor.position.set(dx, 0.002, dz);
      model.crateFloor.position.set(cx, 0.002, cz);
      lamp.position.set(dx + deck.lamp[0] - 0.12, deck.top + 0.12, dz - deck.lamp[1] + 0.14);
      const reach = layout.beside ? 6.4 : 5.2;
      const { shadow } = studio.key;
      Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 2, far: 26 });
      shadow.camera.updateProjectionMatrix();
      const old = lamps;
      lamps = makeLamps(layout);
      scene.add(...lamps.things);
      if (old) {
        scene.remove(...old.things);
        old.dispose();
      }
      return layout;
    },
    /** Gets the graphics card ready for day and night, and calls `show` when it can draw. */
    warm: (night: boolean, show: () => void) =>
      warmUp({ renderer, scene, camera: () => camera, night, light, show, gone: () => gone }),
    /** Where a point on the table is in the picture, in pixels. */
    onPicture: (point: Vector3) => {
      const at = point.clone().project(camera);
      return {
        x: ((at.x + 1) / 2) * canvas.clientWidth,
        y: ((1 - at.y) / 2) * canvas.clientHeight,
      };
    },
    draw: ({ machine, shelf, row, volume, on, power, pressed, knob, dark, lamp: bright }: Show) => {
      const places = [shelf.moving || row.moving, Math.round(machine.swing * 400), machine.sunk, volume, knob].join();
      light(dark, bright, shelf.moving || row.moving || places !== before);
      before = places;
      veil.visible = row.open > 0;
      veil.material.uniforms.strong.value = calm(row.dark);
      looks.forEach(({ disc, sleeve, lift, face, carry, sharpen }, i) => {
        // Held up, it is looked at from close by.
        if (row.open > 0 && Math.abs(i - row.place) <= 2) sharpen();
        const pose = shelf.sleeveNow(i);
        sleeve.position.copy(pose.position);
        sleeve.quaternion.copy(pose.quaternion);
        lift("sleeve", veil.visible);
        face(row.way(i), dark);
        const away = shelf.flights[i].at > 0;
        const peeks = !away && row.peeks[i] > 0;
        // One that comes out of the row stays as bright as it was there.
        lift("disc", veil.visible && (peeks || shelf.flights[i].aside));
        disc.visible = away || peeks;
        carry(peeks ? dark : 0);
        if (peeks) {
          const out = peekPose(pose, row.peeks[i]);
          disc.position.copy(out.position);
          // It turns a little as it comes out.
          disc.quaternion.copy(out.quaternion)
            .multiply(turned.setFromAxisAngle(UP, -row.peeks[i] * 0.9));
        }
        if (!away) return;
        const { position, quaternion } = shelf.disc(i);
        disc.position.copy(position);
        // Between the two lamps there is no light.
        carry(dark * Math.min(Math.max(position.y - deck.discTop, 0), 1));
        const turn = machine.record === i ? machine.disc.turn : shelf.flights[i].turn;
        turned.setFromAxisAngle(UP, -turn);
        leaning.set(Math.cos(turn + i), 0, Math.sin(turn + i));
        tilt.setFromAxisAngle(leaning, machine.record === i ? WARP : 0);
        disc.quaternion.copy(quaternion).multiply(tilt).multiply(turned);
      });
      part.platter.rotation.y = part.mat.rotation.y = -machine.platter.turn;
      part.arm.rotation.y = part.yoke.rotation.y = -machine.swing;
      const ripple = machine.playing ? 0.0011 * Math.sin(machine.disc.turn) : 0;
      part.arm.rotation.x = -LIFT * (1 - calm(machine.sunk)) - ripple;
      part.speed.rotation.y = knob * KNOB;
      const [, y, long] = deck.fader;
      part.fader.position.z = layout.deck[1] - (y - long / 2 + long * volume);
      for (const key of KEYS)
        for (const thing of [part[key], prints.signs[key]])
          thing.position.y = homes.get(thing)!.y - 0.022 * pressed[key];
      prints.showPlaying(on);
      prints.showPart(machine.record === null ? 0 : machine.part, power);
      const glow = Math.max(power, standby);
      materials.glow.emissiveIntensity = 2.6 * glow;
      materials.platter.emissiveIntensity = 0.5 * glow * dark;
      // In a dark room its light is seen further across the deck.
      lamp.intensity = (0.55 + 0.9 * dark) * glow;
      lamp.distance = 1.3 + 0.9 * dark;
      renderer.render(scene, camera);
    },
    dispose: () => {
      gone = true;
      for (const look of looks) look.dispose();
      for (const shape of Object.values(shapes)) shape.dispose();
      model.dispose();
      for (const floor of [model.deckFloor, model.crateFloor, ground]) {
        floor.geometry.dispose();
        floor.material.dispose();
      }
      veil.geometry.dispose();
      veil.material.dispose();
      prints.dispose();
      studio.dispose();
      darkRoom.dispose();
      lamps?.dispose();
      letGo(renderer);
    },
  };
};
