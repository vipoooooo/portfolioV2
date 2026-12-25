import { TextureLoader } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { bring } from "./files";

/** Unpacks one of the models in `src/assets/play`. */
export const openModel = async (name: string) =>
  (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await bring(name), "")).scene;

/** A picture in `src/assets/play`, for the coordinates of this `channel`. */
export const openPicture = async (name: string, channel: number) => {
  const address = URL.createObjectURL(new Blob([await bring(name)], { type: "image/webp" }));
  try {
    const picture = await new TextureLoader().loadAsync(address);
    // Those that were worked out together with a model count from the top, like the model.
    picture.flipY = channel === 0;
    picture.channel = channel;
    return picture;
  } finally {
    URL.revokeObjectURL(address);
  }
};
