import type { Camera, Scene, WebGLRenderer } from "three";

/** Between one light and the next, in milliseconds. */
const PAUSE = 250;
const [DAY, DUSK, NIGHT] = [0, 0.5, 1];

interface Warm {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: () => Camera;
  /** Whether it is night now. */
  night: boolean;
  /** Sets how dark the room is, and how bright the spotlight, from 0 to 1. */
  light: (dark: number, lamp: number) => void;
  /** Draws what there really is to see. */
  show: () => void;
  /** Whether the scene has been left. */
  gone: () => boolean;
  /** Something that must not be held up. The other lights wait for its end. */
  after?: Promise<unknown>;
}

/**
 * Gets the graphics card ready for the day, the dusk and the night, or the first
 * press of the light switch would hold up the page. The light that is on now
 * comes first, and `show` is called as soon as that can be drawn.
 */
export const warmUp = async ({ renderer, scene, camera, night, light, show, gone, after }: Warm) => {
  for (const now of night ? [NIGHT, DUSK, DAY] : [DAY, DUSK, NIGHT]) {
    light(now, now);
    await renderer.compileAsync(scene, camera());
    if (gone()) return;
    // Shadows only get ready when they are drawn. Nobody sees this picture,
    // because the real one follows at once.
    light(now, now);
    renderer.render(scene, camera());
    show();
    await after;
    await new Promise((done) => setTimeout(done, PAUSE));
    if (gone()) return;
  }
};
