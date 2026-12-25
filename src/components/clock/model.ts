import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  TextureLoader,
  Vector2,
  type Group,
  type Material,
  type Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { makePowder, paint } from "../player/looks";
import sizes from "./clock.json";
import { DIAL, printDial } from "./dial";

const FOLDER = "/play/clock";
/** Dots of the picture for each measured dot of the dial. */
const SHARP = 2.5;
/** Makes the brightest part of the picture of the window one. */
const WINDOW = 1.05;

const loadShade = async (name: string) => {
  const picture = await new TextureLoader().loadAsync(`${FOLDER}-${name}.webp`);
  picture.flipY = false;
  // The second set of coordinates was laid out for this.
  picture.channel = 1;
  return picture;
};

export interface Files {
  scene: Group;
  shade: Texture;
  /** How much of the window each spot on the dial sees. */
  window: Texture;
  floor: Texture;
}

export const loadFiles = async (): Promise<Files> => {
  const [{ scene }, shade, window, floor] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${FOLDER}.glb`),
    loadShade("shade"),
    loadShade("window"),
    loadShade("floor"),
  ]);
  return { scene, shade, window, floor };
};

export const HANDS = ["hour", "minute", "second"] as const;

export const makeModel = ({ scene, shade, window: soft, floor: under }: Files) => {
  const print = paint(DIAL.width * SHARP, DIAL.height * SHARP, (pen) => printDial(pen, SHARP));
  // The model counts from the top, like its own pictures.
  print.flipY = false;
  const powder = makePowder();
  powder.repeat.set(2, 2);
  const ao = { aoMap: shade, aoMapIntensity: 1 };
  // Its picture of the window takes the place of a shadow from the case.
  const dial = new MeshStandardMaterial({ map: print, lightMap: soft, lightMapIntensity: 0, roughness: 0.85, envMapIntensity: 0.5, ...ao });
  dial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      float window = min(texture2D(lightMap, vLightMapUv).r * ${WINDOW.toFixed(2)}, 1.0);
      reflectedLight.directDiffuse *= window;
      reflectedLight.directSpecular *= window;`
    );
  };
  const materials: Record<string, Material> = {
    case: new MeshPhysicalMaterial({
      color: "#262627", roughness: 0.62, normalMap: powder, normalScale: new Vector2(0.4, 0.4),
      clearcoat: 0.08, clearcoatRoughness: 0.6, ...ao,
    }),
    dial,
    brass: new MeshStandardMaterial({ color: "#8a7d4a", metalness: 0.75, roughness: 0.42, ...ao }),
    hand: new MeshPhysicalMaterial({ color: "#0a0a0b", roughness: 0.46, clearcoat: 0.2, clearcoatRoughness: 0.4 }),
    yellow: new MeshPhysicalMaterial({ color: "#dcae00", roughness: 0.6, specularIntensity: 0.35, envMapIntensity: 0.6 }),
  };
  const part = (name: string) => {
    const found = scene.getObjectByName(name);
    if (!found) throw new Error(`The clock has no ${name}`);
    found.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      mesh.material = materials[(mesh.material as Material).name];
      mesh.castShadow = name !== "clock";
      mesh.receiveShadow = true;
    });
    return found;
  };
  const clock = part("clock");
  // It throws the shadow of the case on the table, but none on the dial.
  const [wide, tall, deep] = sizes.size;
  const thick = sizes.dial + deep / 2 - 0.02;
  const block = new Mesh(
    new BoxGeometry(wide, tall + sizes.foot * 0.4, thick),
    new MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  );
  block.position.set(0, sizes.middle - sizes.foot * 0.2, thick / 2 - deep / 2);
  block.castShadow = true;
  const hands = HANDS.map((name) => {
    const hand = part(name);
    hand.position.set(0, sizes.middle, sizes.dial);
    return hand;
  });

  // Glass, only seen where the room shines in it.
  const glass = new Mesh(
    new PlaneGeometry(...(sizes.open as [number, number])),
    new MeshPhysicalMaterial({ color: "#000000", transparent: true, opacity: 0.045, roughness: 0.05, depthWrite: false })
  );
  glass.position.set(0, sizes.middle, sizes.size[2] / 2 - 0.05);

  // The shade on the table, where the clock keeps the light away.
  under.channel = 0;
  under.flipY = true;
  under.needsUpdate = true;
  const contact = new Mesh(
    new PlaneGeometry(...(sizes.floor as [number, number])),
    new MeshBasicMaterial({ color: "#2a2520", transparent: true, depthWrite: false, toneMapped: false })
  );
  contact.material.onBeforeCompile = (shader) => {
    shader.uniforms.shade = { value: under };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vShade;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvShade = uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vShade;\nuniform sampler2D shade;")
      .replace("#include <alphamap_fragment>", "diffuseColor.a *= 0.7 * pow(1.0 - texture2D(shade, vShade).r, 1.3);");
  };
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.renderOrder = -1;

  return {
    parts: [clock, block, ...hands, glass, contact],
    hands, contact,
    dispose: () => {
      for (const texture of [shade, soft, under, print, powder]) texture.dispose();
      for (const material of [...Object.values(materials), glass.material, contact.material, block.material]) material.dispose();
      for (const thing of [clock, block, ...hands, glass, contact])
        thing.traverse((mesh) => mesh instanceof Mesh && mesh.geometry.dispose());
    },
  };
};
