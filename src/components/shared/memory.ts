import { SpotLight, DirectionalLight, type Scene, type WebGLRenderer } from "three";
import { onPhone } from "./reach";

/** The finest shadow a phone gets, in dots. Its pictures are not much larger. */
const FINEST = 1024;

/**
 * A phone has little memory for pictures, and shadows take most of it. Half as
 * fine, they still look the same.
 */
export const sparePhone = (scene: Scene) => {
  if (!onPhone()) return;
  scene.traverse((thing) => {
    if (!(thing instanceof SpotLight || thing instanceof DirectionalLight)) return;
    const { shadow } = thing;
    const part = FINEST / shadow.mapSize.x;
    if (!thing.castShadow || part >= 1) return;
    shadow.mapSize.multiplyScalar(part);
    // A little softer than on a computer, or their edge shows its dots.
    shadow.radius *= Math.sqrt(part);
    // The dots are larger, so a surface needs more room before it shades itself.
    shadow.normalBias /= Math.sqrt(part);
  });
};

/**
 * Gives everything back at once. Without this the browser keeps the picture for
 * as long as it likes, and it only allows a few of them on a page.
 */
export const letGo = (renderer: WebGLRenderer) => {
  renderer.dispose();
  renderer.forceContextLoss();
};
