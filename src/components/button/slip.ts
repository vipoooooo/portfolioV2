import { BufferAttribute, BufferGeometry } from "three";
import { nameOf, SETTINGS, TITLES, type Design } from "./design";

/** The paper: how wide it is, and how long when it is all out. */
export const SLIP = { width: 1.2, length: 1.32 };
const STEPS = 28;
/** It leaves the slot nearly upright, and bends over as it gets longer. */
const UPRIGHT = 1.42;
const BEND = 0.66;

/** Where the paper is after so much of it, seen from the side. */
const bendAt = (far: number) => {
  // Paper bends more, the further it stands out.
  let [up, back] = [0, 0];
  const pieces = 12;
  for (let i = 0; i < pieces; i++) {
    const lean = UPRIGHT - BEND * ((far * (i + 0.5)) / pieces) ** 1.15;
    up += (Math.sin(lean) * far) / pieces;
    back += (Math.cos(lean) * far) / pieces;
  }
  return { up, back };
};

/** How high the end of the paper stands, and how far behind the slot. */
export const slipEnd = bendAt(SLIP.length);

/** A strip of paper that comes out of the slot, top first. */
export const makeSlip = () => {
  const shape = new BufferGeometry();
  const place = new BufferAttribute(new Float32Array((STEPS + 1) * 2 * 3), 3);
  const picture = new BufferAttribute(new Float32Array((STEPS + 1) * 2 * 2), 2);
  shape.setAttribute("position", place);
  shape.setAttribute("uv", picture);
  const faces: number[] = [];
  for (let i = 0; i < STEPS; i++) {
    const a = i * 2;
    faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  shape.setIndex(faces);
  return {
    shape,
    /** How much of it is out, from 0 to 1. */
    set: (out: number) => {
      const long = Math.max(out, 0.001) * SLIP.length;
      for (let i = 0; i <= STEPS; i++) {
        const far = (long * i) / STEPS;
        const { up, back } = bendAt(far);
        // What was printed first is at the far end.
        const v = 1 - (long - far) / SLIP.length;
        for (const side of [0, 1]) {
          place.setXYZ(i * 2 + side, (side - 0.5) * SLIP.width, up, -back);
          picture.setXY(i * 2 + side, side, v);
        }
      }
      place.needsUpdate = picture.needsUpdate = true;
      shape.computeVertexNormals();
      shape.computeBoundingSphere();
    },
    dispose: () => shape.dispose(),
  };
};

export const SLIP_PICTURE = [600, Math.round((600 * SLIP.length) / SLIP.width)];

/** Prints the settings on the paper. */
export const printSlip = (pen: CanvasRenderingContext2D, design: Design) => {
  const [width, height] = SLIP_PICTURE;
  const aside = 58;
  pen.fillStyle = "#fffefa";
  pen.fillRect(0, 0, width, height);
  pen.textBaseline = "alphabetic";
  pen.fillStyle = "#1b1b1d";
  pen.textAlign = "left";
  pen.font = '600 52px Inter, sans-serif';
  pen.fillText("Your button", aside, 100);
  SETTINGS.forEach((setting, i) => {
    const y = 186 + i * 76;
    pen.font = '500 38px Inter, sans-serif';
    pen.fillStyle = "#77746f";
    pen.textAlign = "left";
    pen.fillText(TITLES[setting], aside, y);
    pen.fillStyle = "#1b1b1d";
    pen.textAlign = "right";
    pen.fillText(nameOf(design, setting), width - aside, y);
  });
};
