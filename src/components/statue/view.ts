import { PerspectiveCamera, Vector3 } from "three";
import { controlsHeight } from "./layout";
import { ROOM, type Walls } from "./room";

const FIELD_OF_VIEW = 26;
/** Looking down a little, so that pieces on the floor read as lying apart. */
const TILT = 0.17;
/** What must fit in the picture around the statue, in metres. */
const SEEN = { height: 0.98, width: 0.84 };

/** Where to look from, for a picture of this size, and what it shows. */
export const makeView = (width: number, height: number) => {
  const aspect = width / height;
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 0.3, 12);
  const free = 1 - controlsHeight(width) / height;
  const tall = Math.max(SEEN.height / free, SEEN.width / aspect);
  const far = tall / 2 / Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
  const project = (x: number, y: number, z: number) =>
    new Vector3(x, y, z).project(camera);
  const aim = (middle: number) => {
    camera.position.set(0, middle + far * Math.sin(TILT), far * Math.cos(TILT));
    camera.lookAt(0, middle, 0);
    camera.updateMatrixWorld();
  };
  // Raise the view until the floor starts right above the controls.
  const edge = 1 - 2 * free;
  let [low, high] = [-1, 2];
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    aim(middle);
    if (project(0, 0, ROOM.front).y > edge) low = middle;
    else high = middle;
  }

  /** How far the picture reaches to the side along the floor. */
  const side = (z: number) => {
    const right = project(1, 0, z).x;
    return 0.985 / right;
  };
  const right = side(0);
  const walls: Walls = {
    left: right,
    right,
    spread: (right - side(ROOM.front)) / ROOM.front,
  };
  const top = project(0, 1, 0).y;
  const floor = project(0, 0, 0).y;
  return { camera, walls, above: (1.15 * (1 - floor)) / (top - floor) };
};
