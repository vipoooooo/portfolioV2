import {
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShadowMaterial,
  Vector3,
  Group,
  WebGLRenderer,
} from "three";
import { letGo } from "../shared/memory";
import { makeSpotlight } from "../shared/spotlight";
import { warmUp } from "../shared/warmUp";
import { throwShadows } from "../shared/shadows";
import { HOLE, REEL_AT, WALL, type Body } from "./body";
import { makeModel } from "./model";
import { CARD, STRAP, UNIT } from "./sizes";
import { makeHaze, makeStudio } from "./studio";
import { makeView, type layout, type View } from "./view";

const DAY = { around: 0.58, key: 1.5, fill: 1.1, shadow: 0.15, haze: 0.14 };
/** What is left of the light in the room at night. */
const NIGHT = 0.045;
/** The floor is far below the picture; only the wall is seen. */
const DOWN = 14;

/** The picture that someone takes home: as wide and as high as this, in dots. */
export const KEEPSAKE = { width: 1200, height: 1500, wall: "#eeece6" };
const HANGING = {
  card: { at: new Vector3(), turn: new Quaternion() },
  reel: REEL_AT,
  strap: { at: HOLE.clone().add(new Vector3(0, STRAP.length / 2, 0)), turn: new Quaternion() },
};

/**
 * Everything that is seen. It keeps no state of its own but the picture.
 * `radius` is how wide the lamp shines on the wall at night.
 */
export const makeStage = (canvas: HTMLCanvasElement, { radius = 6.6 } = {}) => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  throwShadows(renderer);
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const studio = makeStudio(renderer);
  scene.environment = studio.reflections;
  // From the left and above, as the lamp in the other rooms.
  studio.key.position.set(-5, 9, 13);
  studio.key.shadow.radius = 3.6;
  const reach = 8.5;
  Object.assign(studio.key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 2, far: 34 });
  studio.key.shadow.camera.updateProjectionMatrix();

  const model = makeModel();
  const wall = new Mesh(new PlaneGeometry(90, 60), new ShadowMaterial({ depthWrite: false }));
  wall.position.z = WALL;
  wall.receiveShadow = true;
  wall.renderOrder = -1;
  const haze = makeHaze(CARD.width / UNIT, CARD.height / UNIT, 1);
  haze.mesh.renderOrder = -1;
  const [from, to] = [new Vector3(-4.5, DOWN + 11, 15), new Vector3(0, DOWN + 0.4, 0)];
  const spot = makeSpotlight(
    {
      from, to,
      radius, bright: 3.4, haze: 0.5, room: "#5c564c", tint: "#fff0dc", soft: 1,
    },
    WALL
  );
  spot.light.shadow.radius = 4;
  const room = new Group();
  room.position.y = -DOWN;
  room.add(...spot.things);
  scene.add(...studio.lights, wall, haze.mesh, room, ...model.parts);

  let view: View;
  let gone = false;
  let size = [0, 0];
  const aside = new Vector3();
  let near = 1;
  let cast = 1;
  const light = (dark: number, lamp: number) => {
    const day = NIGHT + (1 - NIGHT) * (1 - dark);
    scene.environmentIntensity = DAY.around * day;
    studio.key.intensity = DAY.key * (1 - dark);
    // It costs a picture of its own, so not when nobody sees it.
    studio.key.castShadow = dark < 1;
    studio.fill.intensity = DAY.fill * day;
    wall.material.opacity = DAY.shadow * (1 - dark) * cast;
    model.gleam(1.35 + 14 * dark);
    haze.mesh.material.opacity = DAY.haze * near * (1 - 0.4 * dark);
    spot.set(lamp);
  };
  /** The model, and its soft shade, which fades as it leaves the wall. */
  const place = (body: Pick<Body, "card" | "strap" | "reel">) => {
    model.place(body);
    const { at, turn } = body.card;
    haze.mesh.position.set(at.x + 0.06, at.y - 0.14, WALL + 0.01);
    haze.mesh.rotation.z = 2 * Math.atan2(turn.z, turn.w);
    // Turned to the side it is narrow, and so is its shade.
    haze.mesh.scale.x = Math.max(Math.abs(1 - 2 * (turn.y * turn.y + turn.z * turn.z)) / Math.max(Math.cos(haze.mesh.rotation.z), 0.3), 0.1);
    // The lamp follows it: a little when it swings, wholly when it is held to read.
    const held = Math.min(Math.max((at.z - 1.6) / 3, 0), 1);
    aside.set(at.x, at.y, at.z * held).multiplyScalar(0.6 + 0.4 * held);
    spot.light.position.copy(from).add(aside);
    spot.light.target.position.copy(to).add(aside);
    // Far from the wall a real shadow gets so soft that it is gone.
    cast = Math.min(Math.max(1.35 - at.z / 4, 0), 1);
    near = Math.max(1 - Math.max(at.z, 0) / 2.4, 0) ** 1.5;
  };
  const setSize = (width: number, height: number, sharp: number) => {
    renderer.setPixelRatio(sharp);
    renderer.setSize(width, height, false);
  };

  return {
    get view() {
      return view;
    },
    /** Takes the card away, so that only the wall is left. */
    clear: (empty: boolean) => {
      for (const part of [...model.parts, haze.mesh]) part.visible = !empty;
    },
    front: model.front,
    back: model.back,
    /** Below `height` the picture may go on for `spill`. The light ends there, little by little. */
    fit: (width: number, height: number, spots?: ReturnType<typeof layout>, spill = 0) => {
      size = [width, height + spill];
      view = makeView(width, height, spots, height + spill);
      const sharp = Math.min(window.devicePixelRatio, 2);
      setSize(width, height + spill, sharp);
      spot.fadeOut(spill && (spill + height * 0.12) * sharp);
    },
    /** Gets the graphics card ready for day and night, without holding up the page. */
    warm: (night: boolean, show: () => void, after?: Promise<unknown>) =>
      warmUp({ renderer, scene, camera: () => view.camera, night, light, show, gone: () => gone, after }),
    draw: (body: Pick<Body, "card" | "strap" | "reel">, { dark, lamp }: { dark: number; lamp: number }) => {
      place(body);
      light(dark, lamp);
      renderer.render(scene, view.camera);
    },
    /**
     * The card on a light wall, for taking home. It is drawn on the same canvas,
     * so the caller has to draw the room again before the page is painted.
     */
    photograph: () => {
      const { width, height, wall: paint } = KEEPSAKE;
      const camera = new PerspectiveCamera(17, width / height, 1, 100);
      camera.position.set(0, 0.86, 9.6 / (2 * Math.tan((17 * Math.PI) / 360)));
      place(HANGING);
      light(0, 0);
      setSize(width, height, 1);
      renderer.setClearColor(paint, 1);
      renderer.render(scene, camera);
      const picture = document.createElement("canvas");
      [picture.width, picture.height] = [width, height];
      picture.getContext("2d")?.drawImage(canvas, 0, 0);
      renderer.setClearColor("#000000", 0);
      setSize(size[0], size[1], Math.min(window.devicePixelRatio, 2));
      return picture;
    },
    dispose: () => {
      gone = true;
      model.dispose();
      spot.dispose();
      haze.dispose();
      wall.geometry.dispose();
      wall.material.dispose();
      studio.dispose();
      letGo(renderer);
    },
  };
};
export type Stage = ReturnType<typeof makeStage>;
