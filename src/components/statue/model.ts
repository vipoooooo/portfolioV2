import type RAPIER from "@dimforge/rapier3d-compat";
import { ObjectSpaceNormalMap, type Mesh, type MeshStandardMaterial } from "three";
import { startEngine } from "../shared/engine";
import { bring } from "../shared/files";
import { openModel } from "../shared/openFiles";
import type { Blueprint } from "./cracks";
import { PIECES } from "./downloads";

export type ModelMesh = Mesh<Mesh["geometry"], MeshStandardMaterial>;

export interface Model {
  statue: ModelMesh;
  hammer: ModelMesh;
  blueprint: Blueprint;
  engine: typeof RAPIER;
}

/** The statue, the hammer, how the statue breaks, and the physics engine. */
export const loadModel = async (name: string): Promise<Model> => {
  const [scene, blueprint, engine] = await Promise.all([
    openModel(name),
    bring(PIECES).then((bytes) => JSON.parse(new TextDecoder().decode(bytes)) as Blueprint),
    startEngine(),
  ]);
  const statue = scene.getObjectByName("statue") as ModelMesh;
  const hammer = scene.getObjectByName("hammer") as ModelMesh;
  // The relief is stored as plain directions, which glTF has no word for.
  statue.material.normalMapType = ObjectSpaceNormalMap;
  // Keeps the face crisp where it turns away from the viewer.
  for (const picture of [statue.material.map, statue.material.normalMap])
    if (picture) picture.anisotropy = 8;
  return { statue, hammer, blueprint, engine };
};
