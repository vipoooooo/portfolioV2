import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  type Group,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { makePowder } from "../player/looks";
import { KNOBS, SOUNDS, type KnobName, type SoundName } from "./design";
import type { LayoutName } from "./panel";

const FOLDER = "/play/button-";

const loadShade = async (name: string) => {
  const picture = await new TextureLoader().loadAsync(`${FOLDER}${name}.webp`);
  picture.flipY = false;
  // The second set of coordinates was laid out for this.
  picture.channel = 1;
  return picture;
};

export interface Files {
  scene: Group;
  shade: Texture;
  floor: Texture;
  powder: Texture;
}

export const loadFiles = async (layout: LayoutName): Promise<Files> => {
  const [{ scene }, shade, floor] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${FOLDER}${layout}.glb`),
    loadShade(`${layout}-shade`),
    loadShade(`${layout}-floor`),
  ]);
  // Lets the page scroll on before the next heavy step.
  await new Promise((done) => setTimeout(done));
  return { scene, shade, floor, powder: makePowder() };
};

const KEY = "#f7f5f0";
const CHOSEN = "#ffc21a";

/** What everything is made of, by the names the model uses. */
const makeMaterials = ({ shade, powder }: Files) => {
  powder.repeat.set(2.4, 2.4);
  const ao = { aoMap: shade, aoMapIntensity: 1 };
  const metal = { color: "#c4c3c0", metalness: 1, roughness: 0.3 };
  return {
    body: new MeshPhysicalMaterial({
      color: "#f1efea", roughness: 0.52, normalMap: powder, normalScale: new Vector2(0.55, 0.55),
      clearcoat: 0.1, clearcoatRoughness: 0.5, ...ao,
    }),
    metal: new MeshStandardMaterial({ ...metal, ...ao }),
    skirt: new MeshStandardMaterial(metal),
    dark: new MeshStandardMaterial({ color: "#141415", metalness: 0.2, roughness: 0.55, ...ao }),
    rubber: new MeshStandardMaterial({ color: "#161617", roughness: 0.9, ...ao }),
    knob: new MeshPhysicalMaterial({ color: "#1d1d1f", metalness: 0.35, roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.4 }),
    mark: new MeshStandardMaterial({ color: "#fbf8f1", roughness: 0.5, emissive: "#fbf8f1", emissiveIntensity: 0.2 }),
    insert: new MeshPhysicalMaterial({ roughness: 0.4, specularIntensity: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.2 }),
    cap: new MeshPhysicalMaterial({ roughness: 0.42, specularIntensity: 0.55, clearcoat: 0.32, clearcoatRoughness: 0.16 }),
    base: new MeshStandardMaterial({ color: "#1a1a1b", metalness: 0.3, roughness: 0.5 }),
    paper: new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide }),
    glass: new MeshPhysicalMaterial({
      color: "#050606", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, emissive: "#ffffff", emissiveIntensity: 0.95,
    }),
  };
};
export type Materials = ReturnType<typeof makeMaterials>;

/** The shade on the table, where the machine keeps the light away. */
const makeFloor = (shade: Texture, [width, depth]: number[]) => {
  shade.channel = 0;
  shade.flipY = true;
  shade.needsUpdate = true;
  const mesh = new Mesh(
    new PlaneGeometry(width, depth),
    new MeshBasicMaterial({ color: "#2a2520", transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.shade = { value: shade };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vShade;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvShade = uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vShade;\nuniform sampler2D shade;")
      .replace("#include <alphamap_fragment>", "diffuseColor.a *= 0.6 * pow(1.0 - texture2D(shade, vShade).r, 1.35);");
  };
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  mesh.renderOrder = -1;
  return mesh;
};

/** Soft shade around the button. It follows its size and its corners. */
export const makeContact = (width: number, depth: number) => {
  const mesh = new Mesh(
    new PlaneGeometry(width, depth),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        size: { value: new Vector2(1, 1) },
        round: { value: 0.1 },
        tint: { value: new Color("#1d1712") },
      },
      vertexShader: `
        varying vec2 at;
        void main() {
          at = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec2 size;
        uniform float round;
        uniform vec3 tint;
        varying vec2 at;
        void main() {
          vec2 far = abs(at) - size + round;
          float away = length(max(far, 0.0)) + min(max(far.x, far.y), 0.0) - round;
          float shade = 0.42 * exp(-max(away, 0.0) * 9.0);
          gl_FragColor = vec4(tint, shade);
        }`,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

export const makeModel = (files: Files, floorSize: number[]) => {
  const materials = makeMaterials(files);
  const find = (name: string) => {
    const found = files.scene.getObjectByName(name);
    if (!found) throw new Error(`The machine has no ${name}`);
    return found;
  };
  const dress = (thing: Object3D, own: Record<string, Material> = {}) => {
    thing.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      const { name } = mesh.material as Material;
      mesh.material = own[name] ?? materials[name as keyof Materials];
      mesh.castShadow = mesh.receiveShadow = true;
    });
    return thing;
  };
  const machine = dress(find("machine"));
  // Every key has a colour of its own, as one of them is lit.
  const keyLooks = SOUNDS.map(() => new MeshPhysicalMaterial({ color: KEY, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.25 }));
  const [key, knob, insert] = [find("key"), find("knob"), find("insert")];
  const keys = Object.fromEntries(
    SOUNDS.map((sound, i) => [sound, dress(key.clone(), { key: keyLooks[i] })])
  ) as Record<SoundName, Object3D>;
  const knobs = Object.fromEntries(
    KNOBS.map((name) => {
      const made = dress(knob.clone(), { metal: materials.skirt });
      if (name === "colour") made.add(dress(insert.clone()));
      return [name, made];
    })
  ) as Record<KnobName, Object3D>;
  const [plain, chosen] = [new Color(KEY), new Color(CHOSEN).multiplyScalar(1.1)];
  return {
    machine, keys, knobs, materials,
    floor: makeFloor(files.floor, floorSize),
    /** How much each key is the chosen one, from 0 to 1. It glows at night. */
    light: (sound: SoundName, part: number, night: number) => {
      const look = keyLooks[SOUNDS.indexOf(sound)];
      look.color.lerpColors(plain, chosen, part);
      look.emissive.copy(chosen);
      look.emissiveIntensity = 0.45 * part * night;
    },
    dispose: () => {
      for (const texture of [files.shade, files.floor, files.powder]) texture.dispose();
      for (const material of [...Object.values(materials), ...keyLooks]) material.dispose();
      for (const thing of [machine, key, knob, insert])
        thing.traverse((mesh) => mesh instanceof Mesh && mesh.geometry.dispose());
    },
  };
};
