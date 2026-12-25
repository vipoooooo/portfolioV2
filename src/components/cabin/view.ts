import { PerspectiveCamera } from "three";
import { aim, between, DEPTH, frameFor, type Box, type Frame, type Spare, type Turned } from "../booth/gaze";
import type { LayoutName } from "../booth/parts";
import { SIZES } from "./parts";

/** How far the eye moves along with a pointer, in tens of centimetres. */
const SWAY = [1.3, 0.8];

/** Where the eye can stand: before the door, at the screens, at the tray. */
export type Stop = "door" | "screens" | "tray";
export const STOPS: Stop[] = ["door", "screens", "tray"];

/** What has to be seen from there, and how far in that lies. */
export const boxFor = (layout: LayoutName, stop: Stop): { box: Box; depth: number } => {
  const { door, top, live, touch, tray, front } = SIZES[layout];
  const low = tray[1] - tray[3] / 2;
  if (stop === "tray") return { box: [-2.5, low - 0.75, 2.5, tray[1] + tray[3] / 2 + 0.75], depth: front };
  if (stop === "screens") {
    const foot = touch[1] - (touch[4] / 2) * Math.cos(touch[5]);
    const half = touch[3] / 2 + 0.32;
    return { box: [-half, foot - 0.75, half, live[1] + live[3] / 2 + 0.34], depth: touch[2] - 0.4 };
  }
  // On phones the name is lit above the door, as there is no room beside it.
  const [aside, above] = layout === "tall" ? [0.42, 1.75] : [1.2, 0.5];
  return { box: [-door - aside, low - 0.7, door + aside, top + above], depth: 0 };
};

/**
 * A frame that lies deeper than the front, as it is seen on the front by an eye
 * that is `over` higher than its middle.
 */
const forward = ({ x, y, wide, high }: Frame, depth: number, over: number): Frame => {
  const near = high + depth / DEPTH;
  return { x, y: y - (over * depth) / (near * DEPTH), wide: (wide * near) / high, high: near };
};
/** How far the eye is above the middle. Close to the slant it looks down on it. */
const OVER: Record<Stop, number> = { door: 0.35, screens: 1.4, tray: 0.9 };

/** So much less room is kept above and below the screens, in pixels. */
const TRIM = 56;

export const makeView = (layout: LayoutName) => {
  const camera = new PerspectiveCamera();
  return {
    camera,
    /** `stop` runs from the first stop, 0, to the last; `lean` from -1 to 1. */
    look: (width: number, height: number, spare: Spare, stop: number, lean: number[], turned: Omit<Turned, "front"> | null = null) => {
      const frames = STOPS.map((name) => {
        const { box, depth } = boxFor(layout, name);
        // There are no words below the screens, so they can be larger.
        const around = name === "screens" ? { ...spare, above: spare.above - (layout === "tall" ? TRIM : TRIM / 2), below: spare.below - TRIM } : spare;
        const seen = forward(frameFor(box, width, height, around), depth, OVER[name]);
        // The steel ends at the floor.
        return { ...seen, y: Math.max(seen.y, SIZES[layout].floor + seen.high / 2) };
      });
      const at = Math.min(Math.floor(stop), STOPS.length - 2);
      const frame = between(frames[at], frames[at + 1], stop - at);
      const over = OVER[STOPS[at]] + (OVER[STOPS[at + 1]] - OVER[STOPS[at]]) * (stop - at);
      const calm = frame.high / frames[0].high;
      aim(camera, frame, [lean[0] * SWAY[0] * calm, lean[1] * SWAY[1] * calm + over], turned && { ...turned, front: frame });
      return frame;
    },
  };
};
