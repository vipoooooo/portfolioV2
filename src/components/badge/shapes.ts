import {
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from "three";
import { CARD, inRoom, SLOT, STRAP, STUD, THICK, UNIT } from "./sizes";

/** A rectangle with round corners, around a point. */
const rounded = <Line extends Path>(line: Line, x: number, y: number, width: number, height: number, round: number) => {
  const [left, bottom] = [x - width / 2, y - height / 2];
  const [right, top] = [left + width, bottom + height];
  line.moveTo(left + round, bottom);
  line.lineTo(right - round, bottom);
  line.absarc(right - round, bottom + round, round, -Math.PI / 2, 0, false);
  line.lineTo(right, top - round);
  line.absarc(right - round, top - round, round, 0, Math.PI / 2, false);
  line.lineTo(left + round, top);
  line.absarc(left + round, top - round, round, Math.PI / 2, Math.PI, false);
  line.lineTo(left, bottom + round);
  line.absarc(left + round, bottom + round, round, Math.PI, 1.5 * Math.PI, false);
  return line;
};

const [WIDE, TALL, ROUND] = [CARD.width / UNIT, CARD.height / UNIT, CARD.round / UNIT];
const [holeX, holeY] = inRoom(SLOT.x, SLOT.y);
const [holeWide, holeTall] = [SLOT.width / UNIT, SLOT.height / UNIT];
const hole = (more = 0) =>
  rounded(new Path(), holeX, holeY, holeWide + 2 * more, holeTall + 2 * more, holeTall / 2 + more - 0.001);

/** One side of the printed card, facing the viewer, with its picture laid out. */
export const makeSheet = () => {
  const shape = rounded(new Shape(), 0, 0, WIDE, TALL, ROUND);
  shape.holes.push(hole(0.03));
  const sheet = new ShapeGeometry(shape, 24);
  const [points, picture] = [sheet.attributes.position, sheet.attributes.uv];
  for (let i = 0; i < points.count; i++) picture.setXY(i, points.getX(i) / WIDE + 0.5, points.getY(i) / TALL + 0.5);
  return sheet;
};

const BEVEL = 0.018;
const extrude = (shape: Shape, deep: number, bevel = BEVEL, segments = 3) => {
  const body = new ExtrudeGeometry(shape, {
    depth: deep - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segments, curveSegments: 20,
  });
  return body.translate(0, 0, bevel - deep / 2);
};

/** The clear edge, where the two sheets of plastic are welded together. */
export const makeRim = () => {
  const out = 0.05 - BEVEL;
  const shape = rounded(new Shape(), 0, 0, WIDE + 2 * out, TALL + 2 * out, ROUND + out);
  shape.holes.push(rounded(new Path(), 0, 0, WIDE - 0.02, TALL - 0.02, ROUND - 0.01));
  return extrude(shape, THICK);
};

/** The raised edge around the hole. */
export const makeLip = () => {
  const out = 0.095;
  const shape = rounded(new Shape(), holeX, holeY, holeWide + 2 * out, holeTall + 2 * out, holeTall / 2 + out);
  shape.holes.push(hole(0.02));
  return extrude(shape, THICK + 0.05, 0.022);
};

const HALF = STRAP.length / 2;
/**
 * The strap from the side: a band that goes up in front of the card, and comes
 * from below around the edge of the hole. The stud presses both halves together.
 * It counts from its own middle, like the strap that the physics moves.
 */
export const makeStrap = () => {
  const { thick, width } = STRAP;
  const open = 0.075;
  const stud = STUD.up - HALF;
  const side = (z: number) => {
    // Outside of the loop, and back along the inside.
    const [out, inside] = [z + thick / 2, z - thick / 2];
    return { out, inside };
  };
  const { out, inside } = side(open);
  const shape = new Shape();
  const bottom = -HALF + 0.02;
  shape.moveTo(-out, bottom);
  shape.absarc(0, bottom, out, Math.PI, 2 * Math.PI, false);
  shape.bezierCurveTo(out, stud - 0.5, thick, stud - 0.5, thick, stud - 0.28);
  shape.lineTo(thick, HALF);
  shape.lineTo(-thick, HALF);
  shape.lineTo(-thick, stud - 0.28);
  shape.bezierCurveTo(-thick, stud - 0.5, -out, stud - 0.5, -out, bottom);
  const loop = new Path();
  loop.moveTo(-inside, bottom);
  loop.absarc(0, bottom, inside, Math.PI, 2 * Math.PI, false);
  loop.bezierCurveTo(inside, stud - 0.55, 0.003, stud - 0.5, 0.003, stud - 0.32);
  loop.lineTo(-0.003, stud - 0.32);
  loop.bezierCurveTo(-0.003, stud - 0.5, -inside, stud - 0.55, -inside, bottom);
  shape.holes.push(loop);
  const body = new ExtrudeGeometry(shape, {
    depth: width - 0.02, bevelThickness: 0.01, bevelSize: 0.006, bevelSegments: 2, curveSegments: 24,
  });
  // From the side to the front: what was right now points at the viewer.
  return body.translate(0, 0, -width / 2 + 0.01).rotateY(-Math.PI / 2);
};

/** Turned on a lathe: a ring, a groove, and a round cap in the middle. */
export const makeStud = () => {
  const r = STUD.radius;
  const line: [number, number][] = [
    [0.17, 0.075], [0.175, 0.1], [0.2, 0.128], [0.235, 0.135], [0.262, 0.12], [0.272, 0.085], [0.28, 0.06],
    [0.292, 0.066], [0.3, 0.1], [0.322, 0.125], [0.35, 0.118], [0.374, 0.09], [r, 0.045], [r, 0], [0, 0],
  ];
  return new LatheGeometry(line.reverse().map(([x, y]) => new Vector2(x, y)), 72).rotateX(Math.PI / 2);
};
/** The hollow in its cap, with six flat sides. */
export const makeHollow = () => {
  const shape = new Shape();
  const lobe = new Path();
  shape.absarc(0, 0, 0.178, 0, 2 * Math.PI, false);
  for (let i = 0; i <= 72; i++) {
    const turn = (i / 72) * 2 * Math.PI;
    const far = 0.118 + 0.011 * Math.cos(6 * turn);
    if (i) lobe.lineTo(Math.cos(turn) * far, Math.sin(turn) * far);
    else lobe.moveTo(far, 0);
  }
  shape.holes.push(lobe);
  return extrude(shape, 0.07, 0.014, 4).translate(0, 0, 0.06);
};

/** The clamp at the end of the strap, with an eye for the cord. */
export const makeClamp = () => {
  const shape = rounded(new Shape(), 0, 0, STRAP.width * 0.92 - 0.08, 0.17, 0.03);
  return extrude(shape, 0.17, 0.07, 8);
};
