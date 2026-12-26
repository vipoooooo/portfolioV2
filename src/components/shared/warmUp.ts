import {
  Mesh, Texture,
  type Camera, type Material, type Object3D, type Scene, type WebGLRenderer,
} from "three";
import { sparePhone } from "./memory";

/** Between one light and the next, in milliseconds. */
const PAUSE = 250;
/** Nothing waits longer than this for one material, in milliseconds. */
const PATIENCE = 3000;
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

const sleep = (long: number) => new Promise<void>((done) => setTimeout(done, long));

let turn: Promise<void> = Promise.resolve();

/** The pieces on the page do their heavy work one after the other. */
const inTurn = async (work: () => Promise<void>) => {
  const before = turn;
  let end = () => {};
  turn = new Promise((done) => (end = done));
  await before;
  try {
    await work();
  } finally {
    end();
  }
};

/** One object for each material, and all the pictures on them. */
const contents = (scene: Scene) => {
  const wearers = new Map<Material, Object3D>();
  const pictures = new Set<Texture>();
  scene.traverse((thing) => {
    const { material } = thing as Partial<Mesh>;
    for (const one of [material ?? []].flat()) {
      // Whatever is inside this object would come along.
      if (!wearers.has(one) && !thing.children.length) wearers.set(one, thing);
      for (const value of Object.values(one))
        if (value instanceof Texture && !value.isRenderTargetTexture) pictures.add(value);
    }
  });
  return { wearers, pictures };
};

/**
 * Gets the graphics card ready for the day, the dusk and the night, or the first
 * press of the light switch would hold up the page. The light that is on now
 * comes first, and `show` is called as soon as that can be drawn.
 *
 * Everything goes in small steps: a phone cannot scroll while one is going on.
 */
export const warmUp = async ({ renderer, scene, camera, night, light, show, gone, after }: Warm) => {
  sparePhone(scene);
  const compile = (now: number, thing: Object3D) => {
    // The scene may have drawn in the meantime, in its own light.
    light(now, now);
    return Promise.race([renderer.compileAsync(thing, camera(), scene), sleep(PATIENCE)]);
  };
  const { wearers, pictures } = contents(scene);

  const getReady = async (now: number) => {
    for (const picture of pictures) {
      if (gone()) return;
      renderer.initTexture(picture);
      pictures.delete(picture);
      await sleep(0);
    }
    for (const [material, wearer] of wearers) {
      if (gone()) return;
      await compile(now, wearer);
      if (gone()) return;
      // Asking for these is what makes Safari finish it, and not the first picture.
      const { currentProgram } = renderer.properties.get(material) as {
        currentProgram?: { getUniforms: () => unknown };
      };
      currentProgram?.getUniforms();
      await sleep(0);
    }
    if (gone()) return;
    await compile(now, scene);
    if (gone()) return;
    // Shadows only get ready when they are drawn. Nobody sees this picture,
    // because the real one follows at once.
    light(now, now);
    renderer.render(scene, camera());
    show();
  };

  for (const now of night ? [NIGHT, DUSK, DAY] : [DAY, DUSK, NIGHT]) {
    await inTurn(() => getReady(now));
    if (gone()) return;
    await after;
    await sleep(PAUSE);
    if (gone()) return;
  }
};
