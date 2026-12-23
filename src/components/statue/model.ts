import RAPIER from "@dimforge/rapier3d-compat";
import { ObjectSpaceNormalMap, type Mesh, type MeshStandardMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Blueprint } from "./cracks";

const MODELS = "/play/statue.glb";
const PIECES = "/play/statue-pieces.json";

export type ModelMesh = Mesh<Mesh["geometry"], MeshStandardMaterial>;

export interface Model {
  statue: ModelMesh;
  hammer: ModelMesh;
  blueprint: Blueprint;
  engine: typeof RAPIER;
}

const loadBlueprint = async (): Promise<Blueprint> => {
  const answer = await fetch(PIECES);
  if (!answer.ok) throw new Error("The statue's pieces are missing");
  return answer.json();
};

/** The statue, the hammer, how the statue breaks, and the physics engine. */
export const loadModel = async (): Promise<Model> => {
  const [{ scene }, blueprint] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODELS),
    loadBlueprint(),
    RAPIER.init(),
  ]);
  const statue = scene.getObjectByName("statue") as ModelMesh;
  const hammer = scene.getObjectByName("hammer") as ModelMesh;
  // The relief is stored as plain directions, which glTF has no word for.
  statue.material.normalMapType = ObjectSpaceNormalMap;
  // Keeps the face crisp where it turns away from the viewer.
  for (const picture of [statue.material.map, statue.material.normalMap])
    if (picture) picture.anisotropy = 8;
  return { statue, hammer, blueprint, engine: RAPIER };
};
