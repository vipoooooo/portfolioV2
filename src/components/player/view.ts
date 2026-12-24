import { PerspectiveCamera, Vector3 } from "three";
import deck from "./deck.json";

const FIELD_OF_VIEW = 24;
/** Narrower than this, the crate stands behind the player, not beside it. */
const BESIDE = 1.12;
/** Height of the eye, in degrees. */
const RISE = { beside: 47, behind: 50 };

export interface Layout {
  beside: boolean;
  /** Where the middle of the player and of the crate stand on the table. */
  deck: [x: number, z: number];
  crate: [x: number, z: number];
}

const layoutFor = (aspect: number): Layout =>
  aspect >= BESIDE
    ? { beside: true, deck: [2.2, 0.1], crate: [-2.55, 0.25] }
    : { beside: false, deck: [0, 1.7], crate: [0, -2.1] };

/** Everything that must stay in the picture. */
const mustShow = ({ deck: [dx, dz], crate: [cx, cz] }: Layout) => {
  const [w, d] = deck.size.map((side) => side / 2);
  const [cw, cd, ch] = [deck.crate[0] / 2, deck.crate[1] / 2, deck.crate[2]];
  const points: Vector3[] = [];
  for (const side of [-1, 1]) {
    points.push(
      new Vector3(dx + side * w, 0, dz + d), new Vector3(dx + side * w, 1.1, dz - d),
      new Vector3(cx + side * cw, 0, cz + cd), new Vector3(cx + side * cw, ch, cz + cd),
      // The tops of the sleeves, leaning back.
      new Vector3(cx + side * 1.6, 3.25, cz - 1.1)
    );
  }
  return points;
};

/**
 * Where to look from, for a picture of this size, so that everything fits
 * between the lettering above and the row below. Both in pixels.
 */
export const makeView = (width: number, height: number, above: number, below: number, aside = 24) => {
  const aspect = width / height;
  const layout = layoutFor(width / (height - above - below));
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 1, 80);
  const rise = ((layout.beside ? RISE.beside : RISE.behind) * Math.PI) / 180;
  const back = new Vector3(0, Math.sin(rise), Math.cos(rise));
  const up = new Vector3(0, Math.cos(rise), -Math.sin(rise));
  const points = mustShow(layout);
  const box = {
    left: -1 + (2 * aside) / width,
    right: 1 - (2 * aside) / width,
    top: 1 - (2 * above) / height,
    bottom: -1 + (2 * below) / height,
  };
  const middle = new Vector3(0, 0.6, 0);
  let far = 16;
  const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
  for (let i = 0; i < 30; i++) {
    camera.position.copy(middle).addScaledVector(back, far);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    const seen = points.map((point) => point.clone().project(camera));
    const xs = seen.map(({ x }) => x);
    const ys = seen.map(({ y }) => y);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
    // One step on the screen is this far where we look.
    const tall = far * slope;
    middle.x += ((left + right - box.left - box.right) / 2) * tall * aspect;
    middle.addScaledVector(up, ((bottom + top - box.bottom - box.top) / 2) * tall);
    far *= Math.max(
      (right - left) / (box.right - box.left),
      (top - bottom) / (box.top - box.bottom)
    ) ** 0.9;
  }
  camera.position.copy(middle).addScaledVector(back, far);
  camera.lookAt(middle);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return { camera, layout };
};
