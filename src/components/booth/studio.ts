import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SpotLight,
  type Texture,
  type WebGLRenderer,
} from "three";

export type Panel = [size: [number, number], bright: number, tint: string, at: [number, number, number], soft?: boolean];

/** What brushed steel sees: a large, even light behind whoever looks. */
const HALL: Panel[] = [
  [[64, 58], 0.44, "#f1ede8", [0, -2, 23], true],
  [[4, 14], 1.3, "#ffb27e", [-17, -2, 7], true],
  [[4, 14], 0.8, "#e8efff", [17, 3, 7], true],
  [[26, 5], 1.1, "#fff6ec", [0, 17, 7], true],
];

/**
 * What chrome sees: hardly anything. A warm lamp to the left lies broad in the
 * bands that face it, a thin one to the right draws a line, and cold daylight
 * is far off and low. Tubes on all four sides give the thin bright edges.
 */
const NIGHT: Panel[] = [
  [[7, 25], 0.85, "#cc5526", [-9.5, -1, 18], true],
  [[2.2, 15], 0.9, "#ff8748", [-13, -3, 14], true],
  [[1.1, 17], 2.2, "#d9622c", [13.5, 1, 14], true],
  [[3.4, 4.4], 0.5, "#4a86d0", [11, -10, 14], true],
  [[26, 8], 0.13, "#8d8a5c", [2, -11, 16], true],
  [[18, 6], 0.36, "#b8653a", [-3, 11, 16], true],
  [[9, 4], 0.5, "#e9e4dc", [4, 9.5, 18], true],
  [[0.8, 18], 5, "#fff0e0", [-19, 0, 3]],
  [[0.8, 18], 4, "#ffe9d6", [19, 0, 3]],
  [[22, 0.8], 6, "#fff7ee", [0, 19, 3]],
  [[18, 0.8], 3.4, "#ffe2c8", [0, -19, 3]],
];

/** White that fades to nothing at its sides, like cloth before a lamp. */
const makeCloth = () => {
  const size = 64;
  const values = new Uint8Array(size * size * 4);
  const fade = (at: number) => Math.sin((Math.min(at, 1 - at) * 2) ** 0.8 * (Math.PI / 2)) ** 1.6;
  for (let i = 0; i < size * size; i++) {
    const v = 255 * fade(((i % size) + 0.5) / size) * fade((Math.floor(i / size) + 0.5) / size);
    values.set([v, v, v, 255], i * 4);
  }
  const cloth = new DataTexture(values, size, size);
  cloth.magFilter = LinearFilter;
  cloth.needsUpdate = true;
  return cloth;
};

/** Far enough for every panel to hang inside. */
const ROOM = 80;
const makeRoom = (panels: Panel[], walls: string, cloth: Texture) => {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(ROOM, 32, 16), new MeshBasicMaterial({ color: walls, side: BackSide })));
  for (const [size, bright, tint, at, soft] of panels) {
    const mesh = new Mesh(
      new PlaneGeometry(...size),
      new MeshBasicMaterial({
        color: new Color(tint).multiplyScalar(bright),
        side: DoubleSide,
        map: soft ? cloth : null,
        blending: AdditiveBlending,
        depthWrite: false,
      })
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  }
  return room;
};

/** Rooms that are only there to be seen in metal, as pictures all around. */
export const makeRooms = (renderer: WebGLRenderer, rooms: [panels: Panel[], walls: string][]) => {
  const maker = new PMREMGenerator(renderer);
  const cloth = makeCloth();
  const pictures = rooms.map(([panels, walls]) => {
    const room = makeRoom(panels, walls, cloth);
    const around = maker.fromScene(room, 0, 0.1, 100, { size: 512 });
    room.traverse((thing) => {
      if (!(thing instanceof Mesh)) return;
      thing.geometry.dispose();
      thing.material.dispose();
    });
    return around;
  });
  maker.dispose();
  cloth.dispose();
  return pictures;
};

/** Metal has no colour of its own; all of it comes from these two rooms. */
export const makeStudio = (renderer: WebGLRenderer) => {
  const [hall, night] = makeRooms(renderer, [[HALL, "#14110f"], [NIGHT, "#050403"]]);

  const key = new SpotLight("#fff4e8", 1, 0, 0.5, 1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 0.01;
  /**
   * At night one lamp under the ceiling shines on the wall, as over a picture
   * in a museum. Its light is gone well before the edges of the card.
   */
  const lamp = new SpotLight("#ffe4c4", 0, 0, 0.5, 1, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0012;
  lamp.shadow.normalBias = 0.015;
  lamp.shadow.camera.near = 4;
  lamp.shadow.camera.far = 40;
  lamp.visible = false;

  return {
    hall: hall.texture,
    night: night.texture,
    key,
    lights: [key, key.target, lamp, lamp.target],
    /** How bright the lamp is, from 0 to 1, and which part of the wall it is for. */
    shine: (bright: number, [x, y]: number[], [wide, high]: number[]) => {
      lamp.visible = bright > 0;
      lamp.intensity = 2.7 * bright;
      const around = Math.min(Math.hypot(wide, high) * 0.38, high * 0.7);
      lamp.position.set(x + around * 0.12, y + around * 1.5, around * 1.85);
      // Aimed a little high, because a slanting light runs down the wall.
      lamp.target.position.set(x, y + around * 0.34, 0);
      lamp.angle = Math.atan((around * 1.04) / lamp.position.distanceTo(lamp.target.position));
    },
    dispose: () => {
      hall.dispose();
      night.dispose();
      for (const light of [key, lamp]) light.dispose();
    },
  };
};
