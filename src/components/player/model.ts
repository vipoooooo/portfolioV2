import {
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import deck from "./deck.json";
import { makeBrushed, makeDots, makeOak, makePowder } from "./looks";

const FOLDER = "/play/record-";

const loadShade = async (name: string) => {
  const picture = await new TextureLoader().loadAsync(`${FOLDER}${name}.webp`);
  picture.flipY = false;
  // The second set of coordinates was laid out for this.
  picture.channel = 1;
  return picture;
};

export const PARTS = ["deck", "platter", "mat", "yoke", "arm", "start", "back", "next", "speed", "fader", "crate"] as const;
export type Part = (typeof PARTS)[number];

export interface Files {
  scene: Group;
  deckShade: Texture;
  crateShade: Texture;
  deckFloor: Texture;
  crateFloor: Texture;
  oak: ReturnType<typeof makeOak>;
  powder: Texture;
}

/** Lets the page scroll on between two heavy steps. */
const breathe = () => new Promise((done) => setTimeout(done));

export const loadFiles = async (): Promise<Files> => {
  const [{ scene }, deckShade, crateShade, deckFloor, crateFloor] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${FOLDER}player.glb`),
    loadShade("deck-shade"), loadShade("crate-shade"),
    loadShade("deck-floor"), loadShade("crate-floor"),
  ]);
  await breathe();
  const oak = makeOak();
  await breathe();
  const powder = makePowder();
  await breathe();
  return { scene, deckShade, crateShade, deckFloor, crateFloor, oak, powder };
};

/** What everything is made of, by the names the model uses. */
const makeMaterials = ({ deckShade, crateShade, oak, powder }: Files) => {
  powder.repeat.set(2.2, 2.2);
  for (const map of [oak.map, oak.roughnessMap]) map.repeat.set(0.28, 0.42);
  const brushed = makeBrushed();
  const dots = makeDots();
  dots.wrapS = dots.wrapT = RepeatWrapping;
  // Once around the platter, over the slanted part of its edge.
  dots.repeat.set(1, 6.2);
  dots.offset.set(0, 0.16);
  dots.colorSpace = SRGBColorSpace;
  const shade = { aoMap: deckShade, aoMapIntensity: 1 };
  const metal = { color: "#b9b8b5", metalness: 1, roughness: 0.34 };
  const dark = { color: "#0c0c0d", metalness: 0.2, roughness: 0.5 };
  const materials = {
    body: new MeshPhysicalMaterial({
      color: "#1b1b1d", roughness: 0.56, metalness: 0.15, normalMap: powder,
      clearcoat: 0.12, clearcoatRoughness: 0.5, ...shade,
    }),
    deckMetal: new MeshStandardMaterial({ ...metal, ...shade }),
    deckDark: new MeshStandardMaterial({ ...dark, ...shade }),
    deckRubber: new MeshStandardMaterial({ color: "#111112", roughness: 0.9, ...shade }),
    glow: new MeshStandardMaterial({ color: "#3a1c10", emissive: "#ff7a3c", emissiveIntensity: 0 }),
    metal: new MeshStandardMaterial(metal),
    dark: new MeshStandardMaterial(dark),
    rubber: new MeshStandardMaterial({ color: "#141415", roughness: 0.86 }),
    satin: new MeshPhysicalMaterial({ color: "#161617", metalness: 0.5, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    knob: new MeshStandardMaterial({ color: "#3b3b3e", metalness: 0.85, roughness: 0.42 }),
    key: new MeshStandardMaterial({ color: "#4a4a4d", metalness: 0.8, roughness: 0.4 }),
    mark: new MeshStandardMaterial({ color: "#f3efe6", roughness: 0.5, emissive: "#f3efe6", emissiveIntensity: 0.25 }),
    accent: new MeshStandardMaterial({ color: "#e2542a", roughness: 0.4 }),
    platter: new MeshStandardMaterial({ map: dots, emissiveMap: dots, emissive: "#ff8a4a", emissiveIntensity: 0, metalness: 0.75, roughness: 0.32, roughnessMap: brushed }),
    wood: new MeshStandardMaterial({ map: oak.map, roughnessMap: oak.roughnessMap, roughness: 0.95, aoMap: crateShade, aoMapIntensity: 1 }),
    crateMetal: new MeshStandardMaterial({ color: "#6d6a63", metalness: 0.9, roughness: 0.45, aoMap: crateShade }),
  };
  return { materials, textures: [powder, oak.map, oak.roughnessMap, brushed, dots] };
};

const makeFloor = (shade: Texture, [width, depth]: number[]) => {
  shade.channel = 0;
  shade.flipY = true;
  shade.needsUpdate = true;
  const mesh = new Mesh(
    new PlaneGeometry(width, depth),
    new MeshBasicMaterial({ color: "#2a2520", transparent: true, depthWrite: false, toneMapped: false })
  );
  // Darker where less light arrives.
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.shade = { value: shade };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vShade;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvShade = uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vShade;\nuniform sampler2D shade;")
      .replace("#include <alphamap_fragment>", "diffuseColor.a *= 0.62 * pow(1.0 - texture2D(shade, vShade).r, 1.35);");
  };
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  mesh.renderOrder = -1;
  return mesh;
};

export const makeModel = (files: Files) => {
  const { materials, textures } = makeMaterials(files);
  const part = {} as Record<Part, Object3D>;
  for (const name of PARTS) {
    const found = files.scene.getObjectByName(name);
    if (!found) throw new Error(`The player has no ${name}`);
    part[name] = found;
    found.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      const { name: kind } = mesh.material as Material;
      const own = {
        deck: { metal: materials.deckMetal, dark: materials.deckDark, rubber: materials.deckRubber },
        crate: { metal: materials.crateMetal },
      }[name as string] as Record<string, Material> | undefined;
      mesh.material = own?.[kind] ?? materials[kind as keyof typeof materials];
      mesh.castShadow = mesh.receiveShadow = true;
    });
  }
  return {
    part,
    materials,
    deckFloor: makeFloor(files.deckFloor, deck.floors.deck),
    crateFloor: makeFloor(files.crateFloor, deck.floors.crate),
    dispose: () => {
      for (const texture of [...textures, files.deckShade, files.crateShade, files.deckFloor, files.crateFloor])
        texture.dispose();
      for (const material of Object.values(materials)) material.dispose();
      for (const found of Object.values(part))
        found.traverse((mesh) => mesh instanceof Mesh && mesh.geometry.dispose());
    },
  };
};

export type Model = ReturnType<typeof makeModel>;
export const WARM = new Color("#ff7a3c");
