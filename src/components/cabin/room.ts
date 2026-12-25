import {
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  type Group,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { makeSteel } from "../booth/looks";
import type { LayoutName } from "../booth/parts";
import { SIZES, type Sizes } from "./parts";

export interface Files {
  scene: Group;
  light: Texture;
  steel: ReturnType<typeof makeSteel>;
}

export const loadFiles = async (layout: LayoutName): Promise<Files> => {
  const [{ scene }, light] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/play/cabin-${layout}.glb`),
    new TextureLoader().loadAsync(`/play/cabin-${layout}-light.webp`),
  ]);
  light.flipY = false;
  light.channel = 1;
  light.anisotropy = 8;
  return { scene, light, steel: makeSteel() };
};

/** The colour and the strength of each of the three lamps. */
export interface Lamps {
  panel: Color;
  tubes: Color;
  ring: Color;
}

/**
 * The light inside was worked out ahead, one lamp per colour of the picture:
 * red for the panel, green for the tubes, blue for the ring around the tray.
 */
const lit = <T extends MeshStandardMaterial>(material: T, light: Texture, sizes: Sizes, lamps: Lamps) => {
  material.lightMap = light;
  const [most, colours] = [new Vector3(sizes.light.panel, sizes.light.tubes, sizes.light.ring), lamps];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      most: { value: most },
      panelLight: { value: colours.panel },
      tubeLight: { value: colours.tubes },
      ringLight: { value: colours.ring },
    });
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 most, panelLight, tubeLight, ringLight;")
      .replace("#include <lights_fragment_maps>", `
        vec3 kept = texture2D(lightMap, vLightMapUv).rgb;
        kept *= kept * most;
        irradiance += (kept.r * panelLight + kept.g * tubeLight + kept.b * ringLight) * PI;`);
  };
  material.customProgramCacheKey = () => "cabin";
  return material;
};

/** Steel that stands beside a bright room: its inner edges take that light. */
const beside = (material: MeshPhysicalMaterial, sizes: Sizes, lamps: Lamps) => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { panelLight: { value: lamps.panel }, tubeLight: { value: lamps.tubes } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vFace = normalize(mat3(modelMatrix) * normal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;\nvarying vec3 vFace;\nuniform vec3 panelLight, tubeLight;")
      .replace("#include <opaque_fragment>", `
        float inner = 1.0 - smoothstep(0.35, 0.8, abs(vFace.z));
        float deep = smoothstep(-0.05, ${sizes.jamb.toFixed(2)}, -vPlace.z);
        float near = smoothstep(${sizes.floor.toFixed(1)}, ${sizes.top.toFixed(1)}, vPlace.y);
        // Hands and years: clouds in the shine, and it darkens towards the floor.
        vec2 at = vPlace.xy * vec2(0.21, 0.13);
        float cloud = sin(at.x * 2.3 + sin(at.y * 3.1 + 1.7)) * sin(at.y * 2.7 + sin(at.x * 1.9)) * 0.5 + 0.5;
        cloud = 0.6 * cloud + 0.4 * (sin(at.x * 7.1 + 2.0 * sin(at.y * 5.3)) * sin(at.y * 6.1 + at.x) * 0.5 + 0.5);
        float high = smoothstep(${(sizes.floor + 1).toFixed(1)}, ${(sizes.top + 1).toFixed(1)}, vPlace.y);
        outgoingLight *= mix(vec3(0.34, 0.27, 0.2), vec3(1.08, 1.06, 1.03), high) * mix(0.9, 1.1, cloud);
        vec3 spill = panelLight * mix(0.06, 0.4, near) + tubeLight * 0.2;
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * spill * (0.55 + 0.9 * deep), inner * 0.85);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "beside";
  return material;
};

export const makeRoom = (files: Files, layout: LayoutName, hall: Texture) => {
  const sizes = SIZES[layout];
  const { light, steel, scene } = files;
  const lamps: Lamps = { panel: new Color(1, 1, 1), tubes: new Color(1, 1, 1), ring: new Color(1, 1, 1) };
  // The brush went up and down here.
  for (const map of [steel.rough, steel.bump, steel.tone]) {
    map.rotation = Math.PI / 2;
    map.repeat.set(0.16, 0.42);
  }
  const materials = {
    steel: beside(new MeshPhysicalMaterial({
      color: "#d8caa9", metalness: 1, roughness: 0.62, map: steel.tone, roughnessMap: steel.rough, normalMap: steel.bump,
      normalScale: new Vector2(0.16, 0.16), envMap: hall,
    }), sizes, lamps),
    white: lit(new MeshStandardMaterial({ color: "#f1f1ef", roughness: 0.5, envMapIntensity: 0.12 }), light, sizes, lamps),
    dark: lit(new MeshStandardMaterial({ color: "#0c0c0d", roughness: 0.32, envMapIntensity: 0.5 }), light, sizes, lamps),
    yellow: lit(new MeshStandardMaterial({ color: "#ffd21c", roughness: 0.42, envMapIntensity: 0.25 }), light, sizes, lamps),
  };
  const glow = { panel: new MeshBasicMaterial(), tubes: new MeshBasicMaterial(), ring: new MeshBasicMaterial() };
  const all: Record<string, Material> = { ...materials, ...glow };
  const group = scene;
  const shapes: Mesh[] = [];
  group.traverse((thing: Object3D) => {
    if (!(thing instanceof Mesh)) return;
    thing.material = all[(thing.material as Material).name];
    shapes.push(thing);
  });
  // It was modelled lying down.
  group.rotation.x = Math.PI / 2;
  return {
    group,
    materials,
    /** How bright each lamp is and its colour; 1 is as bright as by day. */
    shine: (panel: number, tubes: number, ring: number, tint: Color) => {
      lamps.panel.set("#fffaf2").multiplyScalar(0.82 * panel);
      lamps.tubes.set("#ffffff").lerp(tint, 0.7).multiplyScalar(0.42 * tubes);
      lamps.ring.set("#ffffff").lerp(tint, 0.8).multiplyScalar(0.55 * ring);
      glow.panel.color.set("#fffaf2").multiplyScalar(0.25 + 1.1 * panel);
      glow.tubes.color.set("#ffffff").lerp(tint, 0.35).multiplyScalar(0.25 + 1.2 * tubes);
      glow.ring.color.set("#ffffff").lerp(tint, 0.45).multiplyScalar(0.25 + 1.1 * ring);
    },
    dispose: () => {
      for (const { geometry } of shapes) geometry.dispose();
      for (const material of Object.values(all)) material.dispose();
      for (const map of [light, ...Object.values(steel)]) map.dispose();
    },
  };
};
