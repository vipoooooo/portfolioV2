import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
} from "three";
import { makeChance, paint } from "../player/looks";

/** How high every point is, worked out once; it goes on over the edges. */
const makeHeights = (width: number, height: number, at: (x: number, y: number) => number) => {
  const values = new Float64Array(width * height);
  for (let i = 0, y = 0; y < height; y++) for (let x = 0; x < width; x++, i++) values[i] = at(x, y);
  return (x: number, y: number) => values[((y + height) % height) * width + ((x + width) % width)];
};

type Colour = (x: number, y: number) => number;
/** Red and green of every point. Blue is the same as red, or full. */
const data = (width: number, height: number, red: Colour, green = red) => {
  const values = new Uint8Array(width * height * 4).fill(255);
  for (let i = 0, y = 0; y < height; y++)
    for (let x = 0; x < width; x++, i += 4) {
      values[i] = red(x, y);
      values[i + 1] = green(x, y);
      if (red === green) values[i + 2] = values[i];
    }
  const texture = new DataTexture(values, width, height, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
};

/** The fine leathery grain of a painted booth, as directions of the surface. */
export const makeGrain = () => {
  const size = 512;
  const cells = 64;
  const chance = makeChance(41);
  const spots = Float32Array.from({ length: cells * cells * 3 }, chance);
  const wide = size / cells;
  const high = makeHeights(size, size, (x, y) => {
    const cx = Math.floor(x / wide);
    const cy = Math.floor(y / wide);
    let near = 9;
    let next = 9;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const at = (((cy + dy + cells) % cells) * cells + ((cx + dx + cells) % cells)) * 3;
        const u = cx + dx + spots[at] - x / wide;
        const v = cy + dy + spots[at + 1] - y / wide;
        const far = Math.sqrt(u * u + v * v);
        if (far < near) {
          next = near;
          near = far;
        } else if (far < next) next = far;
      }
    // Soft pebbles with narrow creases between them.
    return Math.min((next - near) * 1.7, 1) ** 0.6;
  });
  return data(
    size, size,
    (x, y) => 128 - (high(x + 1, y) - high(x - 1, y)) * 105,
    (x, y) => 128 - (high(x, y + 1) - high(x, y - 1)) * 105
  );
};

/** Steel that was brushed from side to side: how rough, and how it bends. */
export const makeSteel = () => {
  const [width, height] = [256, 1024];
  const chance = makeChance(77);
  // Every line is a scratch that fades in and out along its way.
  const lines = Float32Array.from({ length: height * 3 }, chance);
  const deep = makeHeights(width, height, (x, y) => {
    const row = y * 3;
    const t = (x / width) * 2 * Math.PI;
    return lines[row] * (0.72 + 0.28 * Math.sin(t * Math.round(1 + lines[row + 1] * 3) + lines[row + 2] * 6.28));
  });
  const rough = data(width, height, (x, y) => 120 + 110 * deep(x, y));
  const bump = data(width, height, () => 128, (x, y) => 128 - (deep(x, y + 1) - deep(x, y - 1)) * 60);
  // The scratches also show as lighter and darker lines.
  const tone = data(width, height, (x, y) => 224 + 31 * deep(x, y));
  return { rough, bump, tone };
};

/**
 * What hands leave on polished metal: places that are a little duller, and a
 * surface that is not quite flat, so that no reflection is a straight line.
 */
export const makeSmudge = () => {
  const size = 256;
  const chance = makeChance(5);
  const layers = [4, 9, 23].map((cells) => ({ cells, spots: Float32Array.from({ length: cells * cells }, chance) }));
  const soft = (t: number) => t * t * (3 - 2 * t);
  const cloud = (x: number, y: number, { cells, spots }: (typeof layers)[number]) => {
    const u = (x / size) * cells;
    const v = (y / size) * cells;
    const cx = Math.floor(u);
    const cy = Math.floor(v);
    const spot = (dx: number, dy: number) => spots[((cy + dy) % cells) * cells + ((cx + dx) % cells)];
    const fx = soft(u - cx);
    const row = (dy: number) => spot(0, dy) + (spot(1, dy) - spot(0, dy)) * fx;
    return row(0) + (row(1) - row(0)) * soft(v - cy);
  };
  const high = makeHeights(
    size, size,
    (x, y) => cloud(x, y, layers[0]) * 0.5 + cloud(x, y, layers[1]) * 0.3 + cloud(x, y, layers[2]) * 0.2
  );
  const rough = data(size, size, (x, y) => 150 + 105 * soft(Math.min(Math.max((high(x, y) - 0.32) * 2.6, 0), 1)));
  const bump = data(
    size, size,
    (x, y) => 128 - (high(x + 2, y) - high(x - 2, y)) * 260,
    (x, y) => 128 - (high(x, y + 2) - high(x, y - 2)) * 260
  );
  return { rough, bump };
};

/** A tube behind frosted glass: bright along its middle, dim at its ends. */
export const makeTube = () =>
  paint(64, 256, (pen) => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, 64, 256);
    pen.filter = "blur(9px)";
    pen.fillStyle = "#fff";
    pen.fillRect(17, 14, 30, 228);
    pen.filter = "none";
    pen.fillStyle = "rgba(255,255,255,.28)";
    pen.fillRect(0, 0, 64, 256);
  });

type Line = [text: string, size: number, x: number, y: number, align?: CanvasTextAlign];

/**
 * Letters in the steel. Printed ones are black. Engraved ones stay steel: their
 * upper edge is in the shade and their lower edge catches the light.
 */
export const stamp = (
  [wide, high]: number[],
  sharp: number,
  lines: Line[],
  engraved: Line[] = [],
  more?: (pen: CanvasRenderingContext2D, unit: number) => void
) =>
  paint(wide * sharp, high * sharp, (pen) => {
    const write = (ink: string, dx: number, dy: number, these = lines) => {
      pen.save();
      pen.translate((wide * sharp) / 2 + dx, (high * sharp) / 2 + dy);
      pen.fillStyle = pen.strokeStyle = ink;
      pen.textBaseline = "middle";
      for (const [text, size, x, y, align = "center"] of these) {
        pen.textAlign = align;
        pen.font = `400 ${size * sharp}px "Funnel Display", Inter, sans-serif`;
        pen.letterSpacing = `${size * 0.07 * sharp}px`;
        pen.fillText(text, x * sharp + (align === "center" ? size * 0.035 * sharp : 0), -y * sharp);
      }
      if (these === lines) more?.(pen, sharp);
      pen.restore();
    };
    const step = Math.max(sharp * 0.0045, 1);
    write("rgba(255,253,250,.4)", 0, step);
    write("rgba(0,0,0,.35)", 0, -step * 0.7);
    write("#131110", 0, 0);
    write("rgba(255,253,250,.75)", 0, step * 1.6, engraved);
    write("rgba(20,14,8,.85)", 0, -step * 1.1, engraved);
    write("#6d6459", 0, 0, engraved);
  });
