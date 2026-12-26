import {
  Color,
  Data3DTexture,
  DoubleSide,
  LinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector2,
  Vector4,
  type Group,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { openModel, openPicture } from "../shared/openFiles";
import { cubeOf, FILMS, FIRST, SIDE } from "./films";
import { makeGrain, makeSmudge, makeSteel, makeTube } from "./looks";
import { SHOTS, type LayoutName, type Sizes } from "./parts";
import { BEHIND_GLASS, inTray, nearRoom, onGlass } from "./shaders";

export interface Files {
  scene: Group;
  shade: Texture;
  wall: Texture;
  grain: Texture;
  steel: ReturnType<typeof makeSteel>;
  smudge: ReturnType<typeof makeSmudge>;
}

/** Lets the page scroll on between two heavy steps. */
const breathe = () => new Promise((done) => setTimeout(done));

export const loadFiles = async (layout: LayoutName): Promise<Files> => {
  const [scene, shade, wall] = await Promise.all([
    openModel(`booth-${layout}.glb`),
    openPicture(`booth-${layout}-shade.webp`, 1),
    openPicture(`booth-${layout}-wall.webp`, 0),
  ]);
  await breathe();
  const grain = makeGrain();
  await breathe();
  const steel = makeSteel();
  await breathe();
  return { scene, shade, wall, grain, steel, smudge: makeSmudge() };
};

/** What the metal sees around it, by day and in the dark; see `makeStudio`. */
export type Rooms = Record<"hall" | "night", Texture>;

/** The colours of the film, for the graphics card; see `cubeOf`. */
const makeCube = () => {
  const cube = new Data3DTexture(cubeOf(FILMS[FIRST]), SIDE, SIDE, SIDE);
  cube.minFilter = cube.magFilter = LinearFilter;
  cube.needsUpdate = true;
  return cube;
};

/** What everything is made of, by the names the model uses. */
const makeMaterials = ({ shade, steel, smudge }: Files, { hall, night }: Rooms, { tray, window: pane, opening }: Sizes) => {
  const ao = { aoMap: shade, aoMapIntensity: 1 };
  for (const map of [steel.rough, steel.bump, steel.tone]) map.repeat.set(0.27, 0.8);
  const brushed = {
    metalness: 1, map: steel.tone, roughnessMap: steel.rough,
    normalMap: steel.bump, normalScale: new Vector2(0.35, 0.35),
  };
  for (const map of [smudge.rough, smudge.bump]) map.repeat.set(0.24, 0.24);
  const touched = { roughnessMap: smudge.rough, normalMap: smudge.bump, normalScale: new Vector2(0.11, 0.11) };
  /** How much daylight there is, from 0 to 1. */
  const day = { value: 1 };
  /** What is behind the glass; see `onGlass`. */
  const behind = {
    day,
    live: { value: null as Texture | null },
    /** The part of the picture that fills the glass: its corner and its size. */
    part: { value: new Vector4(0, 0, 1, 1) },
    mirrored: { value: 0 },
    /** 1 when it still has to be developed. */
    raw: { value: 0 },
    film: { value: makeCube() },
    grain: { value: 0 },
    /** The darkest and the brightest that count; see `levelsOf`. */
    levels: { value: new Vector4(0, 1, 0, 0) },
    shown: { value: 0 },
    mark: { value: null as Texture | null },
    marked: { value: 0 },
    /** Changes from picture to picture, for the grain. */
    moment: { value: 0 },
  };
  const made = {
    chrome: nearRoom(new MeshStandardMaterial({ color: "#d8d2ca", metalness: 1, roughness: 0.25, envMap: night, ...touched, ...ao })),
    lip: nearRoom(new MeshStandardMaterial({ color: "#f0e6da", metalness: 1, roughness: 0.15, envMap: night, envMapIntensity: 1.5, ...touched, ...ao })),
    steel: nearRoom(new MeshStandardMaterial({ color: "#cfccc7", metalness: 1, roughness: 0.17, ...ao })),
    plate: nearRoom(new MeshPhysicalMaterial({
      color: "#b3aea7", roughness: 0.52, anisotropy: 0.6, anisotropyRotation: Math.PI / 2, ...brushed, ...ao,
    }), 0.03),
    tray: nearRoom(new MeshPhysicalMaterial({
      color: "#a39a91", roughness: 0.56, anisotropy: 0.4, anisotropyRotation: Math.PI / 2, ...brushed, metalness: 0.7, ...ao, aoMapIntensity: 0.8,
    }), 0.05, inTray(tray), { day }),
    screw: nearRoom(new MeshStandardMaterial({ color: "#c9c6c0", metalness: 1, roughness: 0.28 })),
    dark: new MeshStandardMaterial({ color: "#0b0a0a", metalness: 0.3, roughness: 0.6, ...ao }),
    button: nearRoom(new MeshPhysicalMaterial({ color: "#f4f1ec", metalness: 1, roughness: 0.1, envMap: hall }), 0.02),
    frost: new MeshPhysicalMaterial({
      color: "#dedcd6", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2, emissive: "#fff1dc", emissiveMap: makeTube(), emissiveIntensity: 0,
    }),
    glass: nearRoom(new MeshPhysicalMaterial({
      color: "#030304", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04,
    }), 0.05, onGlass(pane, opening), behind, BEHIND_GLASS),
    photo: new MeshPhysicalMaterial({ color: new Color(1.62, 1.6, 1.56), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.25, side: DoubleSide }),
  };
  return { made, day, behind };
};
export type Materials = ReturnType<typeof makeMaterials>["made"];

/** The painted wall. It is darker where a part keeps the light away. */
const makeWall = ({ grain, wall }: Files, [x, y, wide, high]: number[]) => {
  grain.repeat.set(33, 22);
  const material = new MeshPhysicalMaterial({
    color: "#d30d06", roughness: 0.62, specularIntensity: 0.045,
    normalMap: grain, normalScale: new Vector2(0.75, 0.75), depthWrite: false,
  });
  /** The middle of the picture and its size, for the darker corners. */
  const seen = { value: new Vector4(0, 0, 16, 10) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { seen, kept: { value: wall }, area: { value: new Vector4(x, y, wide, high) } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vOn;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvOn = (modelMatrix * vec4(transformed, 1.0)).xy;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vOn;\nuniform vec4 seen, area;\nuniform sampler2D kept;")
      .replace("#include <opaque_fragment>", `
        vec2 spot = (vOn - area.xy) / area.zw + 0.5;
        float open = texture2D(kept, clamp(spot, 0.0, 1.0)).r;
        vec2 out_ = (vOn - seen.xy) / seen.zw * 2.0;
        float corner = 1.0 - 0.42 * smoothstep(0.35, 1.6, length(out_ * vec2(0.92, 1.0)));
        outgoingLight *= mix(0.16, 1.0, pow(open, 1.25)) * corner;
        #include <opaque_fragment>`);
  };
  const mesh = new Mesh(new PlaneGeometry(90, 60), material);
  mesh.position.set(x, y, 0);
  mesh.receiveShadow = true;
  // First, so that what lies deeper than the wall is drawn over it.
  mesh.renderOrder = -2;
  return { mesh, seen: seen.value };
};

/** The glow of the wire inside, seen through the middle of the glass. */
const HOT = "outgoingLight += emissive * vec3(0.5, 2.6, 4.0) * pow(max(normal.z, 0.0), 7.0) * 0.75;";
const [LAMP_OFF, LAMP_ON] = [new Color("#2c0d03"), new Color("#ff6f0c")];

export const makeModel = (files: Files, rooms: Rooms, sizes: Sizes) => {
  const { made: materials, day, behind } = makeMaterials(files, rooms, sizes);
  const find = (name: string) => {
    const found = files.scene.getObjectByName(name);
    if (!found) throw new Error(`The booth has no ${name}`);
    return found;
  };
  const lamps = Array.from({ length: SHOTS }, () =>
    nearRoom(new MeshPhysicalMaterial({
      color: LAMP_OFF, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, emissive: LAMP_ON, emissiveIntensity: 0,
    }), 0.02, HOT)
  );
  const dress = (thing: Object3D, lamp?: Material) => {
    thing.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      const { name } = mesh.material as Material;
      mesh.material = lamp ?? materials[name as keyof Materials];
      mesh.castShadow = true;
      // The shade that was worked out for the tray is softer than a shadow.
      mesh.receiveShadow = name !== "tray";
    });
    // It was modelled lying down, and hangs on the wall.
    thing.rotation.x = Math.PI / 2;
    return thing;
  };
  const [booth, flash, button, lamp] = ["booth", "flash", "button", "lamp"].map(find);
  return {
    materials,
    day,
    behind,
    booth: dress(booth),
    flash: dress(flash),
    button: dress(button),
    lamps: lamps.map((material) => dress(lamp.clone(), material)),
    /** How brightly one of the counting lamps burns, from 0 to 1. */
    light: (i: number, bright: number) => {
      lamps[i].emissiveIntensity = 0.85 * bright;
    },
    ...makeWall(files, sizes.wall),
    dispose: () => {
      const { steel, smudge } = files;
      for (const texture of [files.shade, files.wall, files.grain, ...Object.values(steel), ...Object.values(smudge)]) texture.dispose();
      materials.frost.emissiveMap?.dispose();
      behind.film.value.dispose();
      for (const material of [...Object.values(materials), ...lamps]) material.dispose();
      for (const thing of [booth, flash, button, lamp])
        thing.traverse((mesh) => mesh instanceof Mesh && mesh.geometry.dispose());
    },
  };
};
