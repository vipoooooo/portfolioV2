import {
  BackSide,
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type WebGLRenderer,
} from "three";

type Panel = [size: [width: number, height: number], bright: number, tint: string, at: [number, number, number]];

/**
 * What the steel and the plastic see: a white room behind the viewer, with a
 * window to the left, and dark gaps between them. Without the gaps, steel looks
 * like grey paint.
 */
const PANELS: Panel[] = [
  [[11, 8], 4.2, "#ffffff", [-9, 9, 13]],
  [[4, 16], 1.9, "#f3f6ff", [14, 1, 9]],
  [[22, 5], 1.15, "#fff6ea", [0, -11, 11]],
  [[3, 14], 4.6, "#ffffff", [-15, 2, 1]],
  [[18, 3], 4.2, "#ffffff", [0, 15, 2]],
  [[16, 15], 0.95, "#fbfaf7", [0, 1, 16]],
  // Two dark flags close to the viewer.
  [[3.2, 12], 0.03, "#000000", [3.4, 0, 11]],
  [[14, 2.2], 0.05, "#000000", [-1, -4.2, 11.5]],
];

export const makeStudio = (renderer: WebGLRenderer) => {
  const room = new Scene();
  const walls = new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: "#6f6e6c", side: BackSide }));
  room.add(walls);
  const things: Mesh[] = [walls];
  for (const [size, bright, tint, at] of PANELS) {
    const mesh = new Mesh(
      new PlaneGeometry(...size),
      new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(bright) })
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
    things.push(mesh);
  }
  const maker = new PMREMGenerator(renderer);
  const around = maker.fromScene(room, 0.015);
  maker.dispose();
  for (const { geometry, material } of things) {
    geometry.dispose();
    (material as MeshBasicMaterial).dispose();
  }

  const key = new DirectionalLight("#fffdf9", 1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.012;
  const fill = new HemisphereLight("#ffffff", "#f2f1ee", 1);
  return {
    reflections: around.texture,
    lights: [key, key.target, fill],
    key,
    fill,
    dispose: () => {
      around.dispose();
      key.shadow.map?.dispose();
    },
  };
};

/**
 * The soft dark around something that hangs close to a wall. It is painted, as
 * no lamp gives it. `width` and `height` are of the thing, `soft` is how far it
 * reaches beyond.
 */
export const makeHaze = (width: number, height: number, soft: number) => {
  const one = 24;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((width + 2 * soft) * one);
  canvas.height = Math.round((height + 2 * soft) * one);
  const pen = canvas.getContext("2d");
  if (pen) {
    // Many thin layers, since Safari has no blur for a canvas. They start close
    // together and end far apart, so that no edge is seen.
    const layers = 40;
    pen.fillStyle = `rgb(0 0 0 / ${2.2 / layers})`;
    for (let i = 0; i < layers; i++) {
      const out = ((i / layers) ** 1.8 * 1.35 - 0.4) * soft * one;
      pen.beginPath();
      pen.roundRect(soft * one - out, soft * one - out, width * one + 2 * out, height * one + 2 * out, Math.max(soft * one * 0.6 + out, 5));
      pen.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  const mesh = new Mesh(
    new PlaneGeometry(width + 2 * soft, height + 2 * soft),
    new MeshBasicMaterial({ color: "#1d1a14", map: texture, transparent: true, depthWrite: false, toneMapped: false })
  );
  return {
    mesh,
    dispose: () => {
      texture.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
};
