import { PerspectiveCamera, Vector3 } from "three";
import { PANELS, type LayoutName } from "./panel";
import { slipEnd, SLIP } from "./slip";

const FIELD_OF_VIEW = 26;
/** How high the eye is, and how far to the left it stands, in degrees. */
const LOOK = { wide: { rise: 43, aside: 8.5 }, tall: { rise: 52, aside: 5 } };

export interface Spare {
  /** For the lettering, down to the machine and down to its paper. */
  above: number;
  paper: number;
  below: number;
  aside: number;
}

/** What must stay in the picture. */
const mustShow = (layout: LayoutName) => {
  const { size, top, slot } = PANELS[layout];
  const [w, d] = size.map((side) => side / 2);
  const body = [-1, 1].flatMap((side) => [
    new Vector3(side * w, 0, d), new Vector3(side * w, top, -d), new Vector3(side * w, top, d),
  ]);
  const paper = [-1, 1].map(
    (side) => new Vector3(slot[0] + (side * SLIP.width) / 2, top + slipEnd.up, -slot[1] - slipEnd.back)
  );
  return { body, paper };
};

/** Where to look from, for a picture of this size, so that everything fits. */
export const makeView = (layout: LayoutName, width: number, height: number, spare: Spare) => {
  const aspect = width / height;
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 1, 80);
  const rise = (LOOK[layout].rise * Math.PI) / 180;
  const turn = (LOOK[layout].aside * Math.PI) / 180;
  const back = new Vector3(-Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise));
  const { body, paper } = mustShow(layout);
  const box = {
    left: -1 + (2 * spare.aside) / width,
    right: 1 - (2 * spare.aside) / width,
    top: 1 - (2 * spare.above) / height,
    bottom: -1 + (2 * spare.below) / height,
  };
  const higher = (2 * (spare.above - spare.paper)) / height;
  const middle = new Vector3(0, 0.6, 0);
  const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
  const [right, up] = [new Vector3(), new Vector3()];
  let far = 14;
  const look = () => {
    camera.position.copy(middle).addScaledVector(back, far);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
  };
  for (let i = 0; i < 30; i++) {
    look();
    camera.matrixWorld.extractBasis(right, up, new Vector3());
    const seen = [
      ...body.map((point) => point.clone().project(camera)),
      ...paper.map((point) => {
        const at = point.clone().project(camera);
        at.y -= higher;
        return at;
      }),
    ];
    const xs = seen.map(({ x }) => x);
    const ys = seen.map(({ y }) => y);
    const [west, east] = [Math.min(...xs), Math.max(...xs)];
    const [low, high] = [Math.min(...ys), Math.max(...ys)];
    // One step on the screen is this far where we look.
    const tall = far * slope;
    middle.addScaledVector(right, ((west + east - box.left - box.right) / 2) * tall * aspect);
    middle.addScaledVector(up, ((low + high - box.bottom - box.top) / 2) * tall);
    far *= Math.max((east - west) / (box.right - box.left), (high - low) / (box.top - box.bottom)) ** 0.9;
  }
  look();
  camera.updateProjectionMatrix();
  return camera;
};
