import { BufferAttribute, BufferGeometry } from "three";

/** Points around each corner, and rings from the bottom to the middle. */
const CORNER = 14;
const EDGE = 9;
const AROUND = 4 * (CORNER + 1);

export interface CapShape {
  width: number;
  depth: number;
  radius: number;
  height: number;
  /** How softly the top runs over into the sides. */
  soft: number;
  /** How far the middle stands above the rim of the top. */
  dome: number;
}

/**
 * A rounded block that can take any size and roundness. Its points stay the
 * same ones, so that it changes shape while a knob is being turned.
 */
export const makeCap = () => {
  // The sides, the soft edge, and three rings on the top before its middle.
  const rings = EDGE + 5;
  const points = new Float32Array((rings * AROUND + 1) * 3);
  const shape = new BufferGeometry();
  const place = new BufferAttribute(points, 3);
  shape.setAttribute("position", place);
  const faces: number[] = [];
  for (let ring = 0; ring < rings - 1; ring++)
    for (let i = 0; i < AROUND; i++) {
      const [a, b] = [ring * AROUND + i, ring * AROUND + ((i + 1) % AROUND)];
      faces.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
    }
  const last = (rings - 1) * AROUND;
  for (let i = 0; i < AROUND; i++) faces.push(last + i, last + ((i + 1) % AROUND), rings * AROUND);
  shape.setIndex(faces);

  /** One outline, moved in by so much, at this height. */
  const outline = (ring: number, { width, depth, radius }: CapShape, inset: number, y: number) => {
    // A corner that is moved in past its own middle becomes a point.
    const round = Math.max(radius - inset, 0.004);
    const x = width / 2 - inset - round;
    const z = depth / 2 - inset - round;
    for (let i = 0; i < AROUND; i++) {
      const corner = Math.floor(i / (CORNER + 1));
      const turn = ((corner + (i % (CORNER + 1)) / CORNER) * Math.PI) / 2;
      place.setXYZ(
        ring * AROUND + i,
        (corner === 0 || corner === 3 ? x : -x) + Math.cos(turn) * round,
        y,
        (corner < 2 ? -z : z) - Math.sin(turn) * round
      );
    }
  };

  return {
    shape,
    set: (cap: CapShape) => {
      const { width, depth, height, soft, dome } = cap;
      const half = Math.min(width, depth) / 2;
      const top = height - dome;
      // The sides lean in a little, as moulded parts do.
      outline(0, cap, 0, 0);
      for (let i = 0; i <= EDGE; i++) {
        const turn = ((i / EDGE) * Math.PI) / 2;
        outline(i + 1, cap, 0.012 + soft * (1 - Math.cos(turn)), top - soft + soft * Math.sin(turn));
      }
      const from = 0.012 + soft;
      [0.3, 0.62, 0.94].forEach((part, i) => {
        const inset = from + (half - from) * part;
        outline(EDGE + 2 + i, cap, inset, top + dome * (1 - (1 - part) ** 2));
      });
      place.setXYZ(rings * AROUND, 0, height, 0);
      place.needsUpdate = true;
      shape.computeVertexNormals();
      shape.computeBoundingSphere();
    },
    dispose: () => shape.dispose(),
  };
};
