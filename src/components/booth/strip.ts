import { BufferAttribute, BufferGeometry } from "three";
import { SHOTS } from "./parts";

/** The strip of photos: how wide and how long, in tens of centimetres. */
export const STRIP = { width: 1, length: 5.3 };
const STEPS = 24;
/** Its middle comes forward a little. */
export const BOW = 0.07;

/** So many times larger the picture is that people take home. */
export const LARGE = 2;
/** Dots of its picture. The frames are as wide as the strip, three by four. */
export const STRIP_PICTURE = [600, Math.round((600 * STRIP.length) / STRIP.width)];
/** Black paper between the frames, and the thin edge beside them. */
const GAP = 32;
const EDGE = 9;
export const frames = Array.from({ length: SHOTS }, (_, i) => {
  const [width, height] = STRIP_PICTURE;
  const high = (height - GAP * (SHOTS + 0.4)) / SHOTS;
  return { x: EDGE, y: GAP * 0.7 + i * (high + GAP), width: width - 2 * EDGE, height: high };
});

/** A strip that stands in the tray: its foot in front, its head at the back. It may be larger, in the same plane. */
export const makeStrip = (foot: number, head: number, [wide, long] = [1, 1]) => {
  const shape = new BufferGeometry();
  const points = new BufferAttribute(new Float32Array((STEPS + 1) * 2 * 3), 3);
  const picture = new BufferAttribute(new Float32Array((STEPS + 1) * 2 * 2), 2);
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const on = 0.5 + (t - 0.5) * long;
    for (const side of [0, 1]) {
      points.setXYZ(
        i * 2 + side,
        (side - 0.5) * STRIP.width * wide,
        (on - 0.5) * STRIP.length,
        foot + (head - foot) * on + BOW * Math.sin(on * Math.PI) + (side ? 0.012 : 0) * on
      );
      picture.setXY(i * 2 + side, side, t);
    }
  }
  const faces: number[] = [];
  for (let i = 0; i < STEPS; i++) {
    const a = i * 2;
    faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  shape.setAttribute("position", points);
  shape.setAttribute("uv", picture);
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
};

/** The black paper with its four frames. `draw` fills one of them. */
export const drawStrip = (
  pen: CanvasRenderingContext2D,
  draw: (pen: CanvasRenderingContext2D, shot: number, size: [width: number, height: number]) => void
) => {
  const [width, height] = STRIP_PICTURE;
  pen.fillStyle = "#0e0c0b";
  pen.fillRect(0, 0, width, height);
  frames.forEach((frame, i) => {
    pen.save();
    pen.beginPath();
    pen.roundRect(frame.x, frame.y, frame.width, frame.height, 7);
    pen.clip();
    pen.translate(frame.x, frame.y);
    draw(pen, i, [frame.width, frame.height]);
    pen.restore();
  });
};
