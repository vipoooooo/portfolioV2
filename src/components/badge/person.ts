import type { SelfieSegmentation } from "@mediapipe/selfie_segmentation";
import graph from "@mediapipe/selfie_segmentation/selfie_segmentation.binarypb?url";
import script from "@mediapipe/selfie_segmentation/selfie_segmentation.js?url";
import model from "@mediapipe/selfie_segmentation/selfie_segmentation.tflite?url";
import loader from "@mediapipe/selfie_segmentation/selfie_segmentation_solution_simd_wasm_bin.js?url";
import engine from "@mediapipe/selfie_segmentation/selfie_segmentation_solution_simd_wasm_bin.wasm?url";

/**
 * Finds the person in a photo, in the browser itself. The files come from this
 * site, and only once someone takes a photo; the photo goes nowhere.
 */
const FILES: Record<string, string> = {
  "selfie_segmentation.binarypb": graph,
  "selfie_segmentation.tflite": model,
  "selfie_segmentation_solution_simd_wasm_bin.js": loader,
  "selfie_segmentation_solution_simd_wasm_bin.wasm": engine,
};
const NOTHING = "data:application/octet-stream,";

type Maker = new (config: { locateFile: (name: string) => string }) => SelfieSegmentation;
const readMaker = () => (window as unknown as { SelfieSegmentation?: Maker }).SelfieSegmentation;

const loadMaker = () =>
  new Promise<Maker>((done, fail) => {
    const found = readMaker();
    if (found) return done(found);
    const tag = document.createElement("script");
    tag.src = script;
    tag.onload = () => {
      const maker = readMaker();
      if (maker) done(maker);
      else fail(new Error("No finder"));
    };
    tag.onerror = () => {
      tag.remove();
      fail(new Error("No finder"));
    };
    document.head.append(tag);
  });

let finder: Promise<SelfieSegmentation> | null = null;

/** Gets it ready while someone still looks into the camera. */
export const readyFinder = () => {
  finder ??= (async () => {
    const Maker = await loadMaker();
    const made = new Maker({ locateFile: (name) => FILES[name] ?? NOTHING });
    made.setOptions({ modelSelection: 0, selfieMode: false });
    await made.initialize();
    return made;
  })();
  // A lost connection may be back for the next photo.
  finder.catch(() => (finder = null));
  return finder;
};

/** White where the person is and clear around them, as large as the photo. */
export const findPerson = async (photo: HTMLCanvasElement): Promise<HTMLCanvasElement> => {
  const made = await readyFinder();
  const mask = document.createElement("canvas");
  [mask.width, mask.height] = [photo.width, photo.height];
  made.onResults(({ segmentationMask }) => {
    mask.getContext("2d")?.drawImage(segmentationMask, 0, 0, mask.width, mask.height);
  });
  await made.send({ image: photo });
  return mask;
};
