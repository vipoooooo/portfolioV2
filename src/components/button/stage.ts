import {
  CanvasTexture,
  DirectionalLight,
  Mesh,
  NeutralToneMapping,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type PerspectiveCamera,
} from "three";
import { letGo } from "../shared/memory";
import { makeStudio } from "../player/studio";
import { makeSpotlight } from "../shared/spotlight";
import { warmUp } from "../shared/warmUp";
import { throwShadows } from "../shared/shadows";
import { makeCap } from "./cap";
import { COLOURS, KNOBS, SOUNDS, type Design, type KnobName, type SoundName } from "./design";
import { drawDisplay, type Reading } from "./display";
import { makeContact, makeModel, type Files } from "./model";
import { BELOW, capOf, PANELS, PIXEL, pointsTo, TRAVEL, type LayoutName } from "./panel";
import { makePrints } from "./prints";
import { makeSlip, printSlip, SLIP_PICTURE } from "./slip";
import { makeView, type Spare } from "./view";

export interface Show extends Reading {
  /** The design as it is now, while its size and corners still move. */
  shape: Design;
  /** How far each knob is turned, from 0 to 1. */
  turned: Record<KnobName, number>;
  /** How far each key is pushed in, and how much it is the chosen one. */
  pressed: Record<SoundName, number>;
  chosen: Record<SoundName, number>;
  /** How much of the paper is out, and how far it has flown off, 0 to 1. */
  out: number;
  gone: number;
}

/** How dark the room is, and how bright the spotlight, from 0 to 1. */
export interface Light {
  dark: number;
  lamp: number;
}

// White takes far less light than the black of the record player.
const DAY = { around: 0.62, key: 1.9, front: 0.45, fill: 0.35, shadow: 0.2 };
/** What is left of the light in the room at night. */
const NIGHT = 0.05;

/** Makes up for the light in the room, so that colours look as they are. */
const VIVID = 1.1;
const KEY_TRAVEL = 0.034;

/** Everything that is seen. It keeps no state of its own but the picture. */
export const makeStage = (canvas: HTMLCanvasElement, files: Files, layout: LayoutName) => {
  const panel = PANELS[layout];
  const { top, well, screen, slot } = panel;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  throwShadows(renderer);
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const studio = makeStudio(renderer);
  scene.environment = studio.reflections;
  const model = makeModel(files, panel.floor);
  const { materials } = model;
  const prints = makePrints(panel);

  const ground = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  // Keeps the front edge from going grey.
  const front = new DirectionalLight("#fff8ef");
  front.position.set(1, 3, 10);

  // The button, on a dark base that has the same outline.
  const cap = makeCap();
  const base = makeCap();
  const button = new Mesh(cap.shape, materials.cap);
  const foot = new Mesh(base.shape, materials.base);
  const floor = top - well[4];
  foot.position.set(well[0], floor, -well[1]);
  button.castShadow = foot.castShadow = foot.receiveShadow = true;
  const contact = makeContact(well[2] - 0.02, well[3] - 0.02);
  contact.position.set(well[0], floor + 0.002, -well[1]);
  button.add(prints.words);

  // The screen lies under glass, a little below the plate.
  const sheet = document.createElement("canvas");
  sheet.height = 256;
  sheet.width = Math.round((256 * screen[2]) / screen[3]);
  const picture = new CanvasTexture(sheet);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 8;
  materials.glass.emissiveMap = picture;
  const glass = new Mesh(new PlaneGeometry(screen[2] - 0.03, screen[3] - 0.03), materials.glass);
  glass.rotation.x = -Math.PI / 2;
  glass.position.set(screen[0], top - 0.012, -screen[1]);
  glass.receiveShadow = true;

  const slip = makeSlip();
  const receipt = document.createElement("canvas");
  [receipt.width, receipt.height] = SLIP_PICTURE;
  const printed = new CanvasTexture(receipt);
  printed.colorSpace = SRGBColorSpace;
  printed.anisotropy = 8;
  materials.paper.map = printed;
  const paper = new Mesh(slip.shape, materials.paper);
  paper.castShadow = paper.receiveShadow = true;
  const mouth = new Vector3(slot[0], top + 0.02, -slot[1]);

  const { keys, knobs } = model;
  for (const name of KNOBS) knobs[name].position.set(panel.knobs[name][0], top + 0.012, -panel.knobs[name][1]);
  SOUNDS.forEach((sound, i) => {
    const [x, y] = panel.keys[i];
    for (const thing of [keys[sound], prints.keys[sound]]) thing.position.set(x, top, -y);
  });
  scene.add(
    ...studio.lights, front, ground, model.floor, model.machine, prints.markings, contact, foot, button, glass, paper,
    ...Object.values(keys), ...Object.values(prints.keys), ...Object.values(knobs)
  );
  const reach = 4.4;
  Object.assign(studio.key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 4, far: 22 });
  studio.key.shadow.camera.updateProjectionMatrix();

  const wide = Math.max(...panel.size);
  const spot = makeSpotlight({
    from: new Vector3(-3.4, 12, 3.2), to: new Vector3(0, top, 0.1),
    radius: wide * 0.74, bright: 3.1, haze: 0.8, tint: "#fff0dc", room: "#544c44", soft: 0.8,
  });
  scene.add(...spot.things);
  const [, , fill] = studio.lights;
  const light = ({ dark, lamp }: Light) => {
    const day = NIGHT + (1 - NIGHT) * (1 - dark);
    scene.environmentIntensity = DAY.around * day;
    studio.key.intensity = DAY.key * (1 - dark);
    // Its shadow costs a picture of its own, so not when nobody sees it.
    studio.key.castShadow = dark < 1;
    front.intensity = DAY.front * (1 - dark);
    if ("intensity" in fill) fill.intensity = DAY.fill * day;
    ground.material.opacity = DAY.shadow * (1 - dark);
    spot.set(lamp);
  };

  let camera: PerspectiveCamera;
  let gone = false;
  let formed = "";
  let shown = "";
  let length = -1;

  /** Gives the button its size and its corners. */
  const form = (design: Design) => {
    const now = `${design.round} ${design.size}`;
    if (now === formed) return;
    formed = now;
    const box = capOf(design);
    cap.set(box);
    const rim = 0.055;
    base.set({ ...box, width: box.width + 2 * rim, depth: box.depth + 2 * rim, radius: box.radius + rim, height: 0.05, soft: 0.02, dome: 0 });
    prints.words.position.y = box.height + 0.003;
    prints.words.scale.setScalar(design.size * 0.35 * PIXEL * 2);
    contact.material.uniforms.size.value.set(box.width / 2 + rim, box.depth / 2 + rim);
    contact.material.uniforms.round.value = box.radius + rim;
  };

  return {
    get camera() {
      return camera;
    },
    /** What can be touched, for finding it under a finger. */
    paper,
    fit: (width: number, height: number, spare: Spare) => {
      camera = makeView(layout, width, height, spare);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
    },
    /** Gets the graphics card ready for the night too, so that it comes at once. */
    warm: (night: boolean, show: () => void) =>
      warmUp({
        renderer, scene, camera: () => camera, night, show,
        light: (dark, lamp) => light({ dark, lamp }), gone: () => gone,
      }),
    /** Where a point is in the picture, in pixels. */
    onPicture: (point: Vector3) => {
      const at = point.clone().project(camera);
      return { x: ((at.x + 1) / 2) * canvas.clientWidth, y: ((1 - at.y) / 2) * canvas.clientHeight };
    },
    /** Puts these settings on a fresh piece of paper. */
    print: (design: Design) => {
      const pen = receipt.getContext("2d");
      if (pen) printSlip(pen, design);
      printed.needsUpdate = true;
    },
    draw: (show: Show, room: Light) => {
      const { shape, design, down } = show;
      light(room);
      form(shape);
      // It gets wider as it is squeezed, and slimmer as it springs up.
      button.position.set(well[0], floor - BELOW - TRAVEL * down, -well[1]);
      button.scale.set(1 + 0.03 * down, 1 - 0.03 * down, 1 + 0.03 * down);
      materials.cap.color.set(COLOURS[design.colour].hex).multiplyScalar(VIVID);
      materials.insert.color.copy(materials.cap.color);
      prints.inkFor(design.colour);
      for (const name of KNOBS) knobs[name].rotation.y = -pointsTo(show.turned[name]);
      for (const sound of SOUNDS) {
        const low = KEY_TRAVEL * Math.max(show.pressed[sound], 0.5 * show.chosen[sound]);
        keys[sound].position.y = top - low;
        prints.keys[sound].position.y = top + 0.0752 - low;
        model.light(sound, show.chosen[sound], room.lamp);
      }
      const reading = JSON.stringify([design, show.setting, show.since, down]);
      if (reading !== shown) {
        shown = reading;
        const pen = sheet.getContext("2d");
        if (pen) drawDisplay(pen, [sheet.width, sheet.height], show);
        picture.needsUpdate = true;
      }
      if (show.out !== length) slip.set((length = show.out));
      paper.visible = show.out > 0 && show.gone < 1;
      // Torn off, it sails up and away.
      paper.position.copy(mouth).add(new Vector3(0.25, 0.9, -0.5).multiplyScalar(show.gone));
      paper.rotation.set(-0.35 * show.gone, 0, -0.3 * show.gone);
      materials.paper.transparent = show.gone > 0;
      materials.paper.opacity = 1 - show.gone;
      renderer.render(scene, camera);
    },
    dispose: () => {
      gone = true;
      model.dispose();
      spot.dispose();
      prints.dispose();
      for (const thing of [cap, base, slip]) thing.dispose();
      for (const mesh of [ground, model.floor, contact, glass]) mesh.geometry.dispose();
      for (const material of [ground.material, model.floor.material, contact.material]) material.dispose();
      picture.dispose();
      printed.dispose();
      studio.dispose();
      letGo(renderer);
    },
  };
};
export type Stage = ReturnType<typeof makeStage>;
