import { PerspectiveCamera } from "three";
import { aim, between, frameFor, NONE, type Box, type Sides, type Spare } from "./gaze";
import { SIZES, type LayoutName } from "./parts";
import { PANELS } from "./places";

/** How far the eye moves along with a pointer, in tens of centimetres. */
const SWAY = [1.5, 1];

const around = (boxes: number[][]): Box => [
  Math.min(...boxes.map(([x, , w]) => x - w / 2)),
  Math.min(...boxes.map(([, y, , h]) => y - h / 2)),
  Math.max(...boxes.map(([x, , w]) => x + w / 2)),
  Math.max(...boxes.map(([, y, , h]) => y + h / 2)),
];

/** What stays in the picture while photos are taken, and when they arrive. */
export const stopsFor = (layout: LayoutName): [camera: Box, tray: Box] => {
  const { window, flashes, plate, sign, tray } = SIZES[layout];
  const { boards, maker } = PANELS[layout];
  const [under, ...others] = boards.map(({ area }) => area);
  const name = [maker.x, maker.y, 13 * maker.size, 1.4 * maker.size];
  const [camera, arrived] = [[window, ...flashes, plate, under, name], [sign, tray, ...others]];
  // Large screens show everything at once, so the view never has to move.
  if (layout === "wide") {
    const all = around([...camera, ...arrived]);
    return [all, all];
  }
  return [around(camera), around(arrived)];
};

/** Looks at the red wall; see `aim`. */
export const makeView = (layout: LayoutName) => {
  const camera = new PerspectiveCamera();
  const stops = stopsFor(layout);
  return {
    camera,
    /** So many pixels it is from one stop to the other. */
    travel: (width: number, height: number, spare: Spare) => {
      const [from, to] = stops.map((box) => frameFor(box, width, height, spare));
      return ((from.y - to.y) * height) / from.high;
    },
    /** `focus` goes from the camera, 0, to the tray, 1; `lean` from -1 to 1. The canvas may be larger, by `sides`. */
    look: (width: number, height: number, spare: Spare, focus: number, lean: number[], sides: Sides = NONE) => {
      const [from, to] = stops.map((box) => frameFor(box, width, height, spare));
      const frame = between(from, to, focus);
      // On phones the tray is seen from a little to the left, for its depth.
      const beside = lean[0] * SWAY[0] - (layout === "tall" ? 1.1 * focus : 0);
      const over = lean[1] * SWAY[1] + 0.25 + (layout === "tall" ? 1.9 * focus : 0);
      const one = frame.high / height;
      aim(camera, frame, [beside, over], { above: sides.above * one, right: sides.right * one, below: sides.below * one, left: sides.left * one });
      return frame;
    },
  };
};
