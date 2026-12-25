import { PerspectiveCamera, Vector3, type Quaternion } from "three";
import { CARD, inRoom, onCard, UNIT, type Box } from "./sizes";

const FIELD_OF_VIEW = 17;
/** Below this width the words are above the card, and not beside it. */
export const SMALL = 620;

/** Where the middle of the card is in the picture, and how long one unit is there. */
export interface Spot {
  x: number;
  y: number;
  unit: number;
}
export const [WIDE, TALL] = [CARD.width / UNIT, CARD.height / UNIT];
/** The strap above the card, up to its clamp. */
export const ABOVE = 1.7;

/**
 * Where it hangs, and where it is held while someone works on it: larger, and
 * clear of the words on the wall and of the buttons.
 */
export const layout = (width: number, height: number): { hang: Spot; show: Spot } => {
  if (width <= SMALL) {
    const [top, bottom] = [width * 0.154 + 84, height - 78];
    const room = bottom - top;
    const unit = Math.min((width * 0.62) / WIDE, room / (TALL + ABOVE));
    const large = Math.min((width * 0.86) / WIDE, room / (TALL + 0.35));
    return {
      hang: { x: width / 2, y: bottom - (TALL * unit) / 2 - Math.max(room - (TALL + ABOVE) * unit, 0) / 2, unit },
      show: { x: width / 2, y: top + (TALL * large) / 2 + (room - TALL * large) * 0.7, unit: large },
    };
  }
  const unit = Math.min((height * 0.64) / TALL, (width * 0.36) / WIDE);
  const large = Math.min((height - 64) / TALL, (width * 0.47) / WIDE);
  return {
    hang: { x: width * 0.7, y: height * 0.55, unit },
    show: { x: width * 0.7, y: height / 2, unit: large },
  };
};

export interface Hit {
  /** In the room. */
  point: Vector3;
  /** In dots of the card, or nothing for the strap. */
  dots: [x: number, y: number] | null;
}

/** `tall` is for a picture that goes on below the part that all this is laid out in. */
export const makeView = (width: number, height: number, { hang, show } = layout(width, height), tall = height) => {
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, width / height, 1, 1000);
  /** Where the card is in the picture now, and how far away. */
  let now = hang;
  let far = 1;
  /** Moves the camera, not the card: closer makes it larger. */
  const look = (spot: Spot) => {
    now = spot;
    far = height / spot.unit / (2 * Math.tan((FIELD_OF_VIEW * Math.PI) / 360));
    camera.position.z = far;
    camera.far = far * 4;
    // Moves the picture itself, so that the card is always seen from its front.
    camera.setViewOffset(width, height, width / 2 - spot.x, height / 2 - spot.y, width, tall);
    camera.updateMatrixWorld();
  };
  look(hang);

  const at = (x: number, y: number, z: number) => {
    const one = (1 - z / far) / now.unit;
    return new Vector3((x - now.x) * one, (now.y - y) * one, z);
  };
  const place = at(show.x, show.y, far * (1 - hang.unit / show.unit));

  return {
    camera,
    look,
    hang,
    /** The point under the pointer, at a depth in the room. */
    at,
    /** Where the card is held while someone works on it. */
    place,
    /** Where a part of the card is in the picture then, in pixels. */
    boxOf: ({ x, y, width: wide, height: tall }: Box): Box => {
      const [left, top] = inRoom(x, y);
      const one = show.unit / UNIT;
      return { x: show.x + left * show.unit, y: show.y - top * show.unit, width: wide * one, height: tall * one };
    },
    /** What is under the pointer: the card, or its strap just above it. */
    hit: (x: number, y: number, { at: middle, turn }: { at: Vector3; turn: Quaternion }): Hit | null => {
      const back = turn.clone().invert();
      const eye = camera.position.clone().sub(middle).applyQuaternion(back);
      const way = at(x, y, 0).sub(camera.position).applyQuaternion(back);
      if (Math.abs(way.z) < 1e-6) return null;
      const long = -eye.z / way.z;
      if (long < 0) return null;
      const on = eye.addScaledVector(way, long);
      const inside = Math.abs(on.x) < WIDE / 2 && Math.abs(on.y) < TALL / 2;
      const strap = Math.abs(on.x) < 0.6 && on.y > 0 && on.y < TALL / 2 + ABOVE;
      if (!inside && !strap) return null;
      const point = on.clone().applyQuaternion(turn).add(middle);
      // Seen from behind there is nothing to write on.
      const front = way.z < 0;
      return { point, dots: inside && front ? onCard(on.x, on.y) : null };
    },
  };
};
export type View = ReturnType<typeof makeView>;
