import {
  Color,
  Group,
  Mesh,
  NeutralToneMapping,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
  type PerspectiveCamera,
} from "three";
import { makeStudio } from "../player/studio";
import { makeSpotlight } from "../shared/spotlight";
import { warmUp } from "../shared/warmUp";
import { throwShadows } from "../shared/shadows";
import sizes from "./clock.json";
import { makeModel, type Files } from "./model";
import type { Hands } from "./time";
import { makeView, type Spare } from "./view";

export interface Show {
  hands: Hands;
  /** How far the clock is turned to the side, in radians. */
  turn: number;
  /** How dark the room is, and how bright the spotlight, from 0 to 1. */
  dark: number;
  lamp: number;
}

const DAY = { around: 1.1, key: 5.4, fill: 0.35, shadow: 0.2 };
/** What is left of the light in the room at night. */
const NIGHT = 0.05;
/** Everything that is seen. It keeps no state of its own but the picture. */
export const makeStage = (canvas: HTMLCanvasElement, files: Files) => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  throwShadows(renderer);
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const studio = makeStudio(renderer);
  scene.environment = studio.reflections;
  // From the right and above, so that the case shades its own dial.
  studio.key.position.set(2.4, 8.6, 8.4);
  studio.key.shadow.radius = 14;
  const reach = 4.6;
  Object.assign(studio.key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 3, far: 22 });
  studio.key.shadow.camera.updateProjectionMatrix();
  const [, , fill] = studio.lights;

  const model = makeModel(files);
  const body = new Group();
  body.add(...model.parts);
  const ground = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  // Dim, so that it does not stand out. It stands on the page, which has no wall and no edge for a beam to end at.
  const spot = makeSpotlight({
    from: new Vector3(2.6, 9.2, 8.4), to: new Vector3(0, sizes.middle, 0),
    radius: 3.7, bright: 3.8, haze: 0, room: "#4d453d", tint: "#fff0dc", soft: 1,
  });
  // The hands are so close to the dial that a lamp draws them sharply. The dial
  // is bright, and throws some light back into their shadow.
  spot.light.shadow.radius = 1.6;
  spot.light.shadow.intensity = 0.55;
  scene.add(...studio.lights, body, ground, ...spot.things);

  let camera: PerspectiveCamera;
  let gone = false;
  const light = (dark: number, lamp: number) => {
    const day = NIGHT + (1 - NIGHT) * (1 - dark);
    scene.environmentIntensity = DAY.around * day;
    studio.key.intensity = DAY.key * (1 - dark);
    // It costs a picture of its own, so not when nobody sees it.
    studio.key.castShadow = dark < 1;
    if ("intensity" in fill) fill.intensity = DAY.fill * day;
    ground.material.opacity = DAY.shadow * (1 - dark);
    model.contact.material.color = new Color("#2a2520").lerp(new Color("#000000"), dark);
    spot.set(lamp);
  };

  return {
    fit: (width: number, height: number, spare: Spare) => {
      camera = makeView(width, height, spare);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      const dots = renderer.getPixelRatio();
      spot.fadeSides(width * dots, spare.aside * dots);
    },
    /** Gets the graphics card ready for day and night, without holding up the page. */
    warm: (night: boolean, show: () => void) =>
      warmUp({ renderer, scene, camera: () => camera, night, light, show, gone: () => gone }),
    draw: ({ hands, turn, dark, lamp }: Show) => {
      const { hour, minute, second } = hands;
      [hour, minute, second].forEach((part, i) => {
        model.hands[i].rotation.z = -part * 2 * Math.PI;
      });
      body.rotation.y = turn;
      light(dark, lamp);
      renderer.render(scene, camera);
    },
    dispose: () => {
      gone = true;
      model.dispose();
      spot.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      studio.dispose();
      renderer.dispose();
    },
  };
};
export type Stage = ReturnType<typeof makeStage>;
