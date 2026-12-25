import {
  BackSide,
  BoxGeometry,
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

/**
 * What the player stands in, seen only in its reflections: a dim room with a
 * large window of light above, a strip behind, and a pale table below.
 */
export const makeStudio = (renderer: WebGLRenderer) => {
  const room = new Scene();
  const things: Mesh[] = [];
  const light = (width: number, height: number, bright: number, at: [number, number, number], tint = "#ffffff") => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(bright) })
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
    things.push(mesh);
  };
  const walls = new Mesh(
    new SphereGeometry(20, 32, 16),
    new MeshBasicMaterial({ color: "#57575a", side: BackSide })
  );
  const table = new Mesh(new BoxGeometry(40, 0.1, 40), new MeshBasicMaterial({ color: "#a9a8a6" }));
  table.position.y = -3;
  room.add(walls, table);
  things.push(walls, table);
  light(9, 6, 7, [-6, 11, 3]);
  light(14, 2.2, 9, [1, 7, -12], "#fff8ee");
  light(3, 9, 3.2, [13, 5, 2], "#eef4ff");

  const maker = new PMREMGenerator(renderer);
  const around = maker.fromScene(room, 0.02);
  maker.dispose();
  for (const { geometry, material } of things) {
    geometry.dispose();
    (material as MeshBasicMaterial).dispose();
  }

  const key = new DirectionalLight("#fffaf2", 2.4);
  key.position.set(-4.5, 11, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  const fill = new HemisphereLight("#ffffff", "#cfc9bd", 0.35);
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
