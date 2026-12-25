import { PerspectiveCamera, Vector3 } from "three";
import sizes from "./clock.json";

const FIELD_OF_VIEW = 13;
/** How high the eye is, in radians. */
const RISE = 0.07;

/** Room for the lettering above, the words below, and at the sides, in pixels. */
export interface Spare {
  above: number;
  below: number;
  aside: number;
}

/**
 * Where to look from, so that the clock fills what is left of the picture. The
 * eye stays put when the clock turns; there is room for its corners.
 */
export const makeView = (width: number, height: number, { above, below, aside }: Spare) => {
  const [wide, tall, deep] = sizes.size;
  const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
  const free = { width: width - 2 * aside, height: height - above - below };
  // How far away the front has to be for it to fit in the free part.
  const whole = tall + sizes.foot;
  const far = Math.max((wide * height) / free.width, (whole * height) / free.height) / (2 * slope);
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, width / height, 1, 200);
  const middle = new Vector3(0, whole / 2, deep / 2);
  camera.position.copy(middle).add(new Vector3(0, Math.sin(RISE), Math.cos(RISE)).multiplyScalar(far));
  camera.lookAt(middle);
  // Moves the picture itself, so that the clock is not seen from another side.
  camera.setViewOffset(width, height, 0, (below - above) / 2, width, height);
  camera.updateMatrixWorld();
  return camera;
};
