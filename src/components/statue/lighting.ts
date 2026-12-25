import {
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  ShadowMaterial,
  Vector3,
} from "three";
import { makeSpotlight, type Spot } from "../shared/spotlight";

/**
 * The lamp hangs on the side that he looks to: that opens his eyes, and leaves
 * the cheek and the ear in a soft shadow.
 */
export const LAMP: Spot = {
  from: new Vector3(1.15, 2.35, 1.4),
  to: new Vector3(0, 0.24, 0),
  radius: 0.56,
  bright: 6.4,
  // Plaster dust hangs in this air, so the beam shows more than elsewhere.
  haze: 4,
  soft: 0.35,
  room: "#544f47",
};

/** What each light gives by day, and with the lights off. */
const KEY = [2.6, 0];
const SKY = [1.1, 0.4];
const AMBIENT = [0.25, 0.05];
const RIM = [0.5, 2.6];
/** At night it comes from behind his dark side, to part it from the wall. */
const BEHIND = [new Vector3(3, 1.5, -2), new Vector3(-2.4, 1.2, -2.4)];
const TINTS = {
  rim: ["#fff6e8", "#9db8e8"],
  sky: ["#ffffff", "#8fa3c8"],
  ground: ["#cfc9bd", "#e8b989"],
};
const SHADOW = 0.24;

const mix = ([day, night]: number[], dark: number) => day + (night - day) * dark;

/** All that lights the room, by day and at night. */
export const makeLighting = () => {
  const key = new DirectionalLight("#ffffff", KEY[0]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.005;
  key.position.set(-1.4, 3.2, 2.1);
  key.target.position.set(0, 0.2, 0);
  const rim = new DirectionalLight(TINTS.rim[0], RIM[0]);
  const sky = new HemisphereLight(TINTS.sky[0], TINTS.ground[0], SKY[0]);
  const ambient = new AmbientLight("#ffffff", AMBIENT[0]);
  const ground = new Mesh(
    new PlaneGeometry(12, 8),
    new ShadowMaterial({ opacity: SHADOW, depthWrite: false })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const spot = makeSpotlight(LAMP);
  // This room is small: more than this lifts the shadows off what throws them.
  spot.light.shadow.normalBias = key.shadow.normalBias;
  const tints = Object.fromEntries(
    Object.entries(TINTS).map(([name, pair]) => [name, pair.map((tint) => new Color(tint))])
  ) as Record<keyof typeof TINTS, Color[]>;

  return {
    objects: [ground, key, key.target, rim, sky, ambient, ...spot.things],
    spot: spot.light,
    /** The day's shadows reach this far to both sides. */
    fit: (reach: number) => {
      Object.assign(key.shadow.camera, {
        left: -reach, right: reach, top: 1.1, bottom: -0.8, near: 0.5, far: 7,
      });
      key.shadow.camera.updateProjectionMatrix();
    },
    set: (dark: number, lamp: number) => {
      key.intensity = mix(KEY, dark);
      rim.intensity = mix(RIM, dark);
      sky.intensity = mix(SKY, dark);
      ambient.intensity = mix(AMBIENT, dark);
      rim.position.lerpVectors(BEHIND[0], BEHIND[1], dark);
      rim.color.lerpColors(tints.rim[0], tints.rim[1], dark);
      sky.color.lerpColors(tints.sky[0], tints.sky[1], dark);
      sky.groundColor.lerpColors(tints.ground[0], tints.ground[1], dark);
      // The day's shadow is not worked out while nobody sees it.
      key.shadow.autoUpdate = ground.visible = dark < 1;
      ground.material.opacity = SHADOW * (1 - dark);
      spot.set(lamp);
    },
    dispose: () => {
      ground.geometry.dispose();
      ground.material.dispose();
      key.shadow.map?.dispose();
      spot.dispose();
    },
  };
};
