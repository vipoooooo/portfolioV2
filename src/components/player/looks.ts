import {
  CanvasTexture,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
} from "three";

/** The same picture every time, so that nothing jumps between visits. */
export const makeChance = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const paint = (
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void,
  { color = true, repeat = false } = {}
) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (pen) draw(pen);
  const texture = new CanvasTexture(canvas);
  if (color) texture.colorSpace = SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};

const data = (width: number, height: number, at: (x: number, y: number) => [number, number, number]) => {
  const values = new Uint8Array(width * height * 4).fill(255);
  for (let i = 0, y = 0; y < height; y++)
    for (let x = 0; x < width; x++, i += 4) {
      const color = at(x, y);
      values[i] = color[0];
      values[i + 1] = color[1];
      values[i + 2] = color[2];
    }
  const texture = new DataTexture(values, width, height, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
};

/** Smooth noise that repeats after `size` steps, from 0 to 1. */
const makeNoise = (size: number, seed: number) => {
  const chance = makeChance(seed);
  const grid = Float32Array.from({ length: size * size }, chance);
  return (x: number, y: number) => {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    let tx = x - left;
    let ty = y - top;
    tx *= tx * (3 - 2 * tx);
    ty *= ty * (3 - 2 * ty);
    // Every size is a power of two, so this also wraps around below zero.
    const x0 = left & (size - 1);
    const x1 = (left + 1) & (size - 1);
    const y0 = (top & (size - 1)) * size;
    const y1 = ((top + 1) & (size - 1)) * size;
    const low = grid[y0 + x0] * (1 - tx) + grid[y0 + x1] * tx;
    const high = grid[y1 + x0] * (1 - tx) + grid[y1 + x1] * tx;
    return low * (1 - ty) + high * ty;
  };
};

/** Bumps as directions: how the light bends on powder-coated metal. */
export const makePowder = () => {
  const size = 256;
  const fine = makeNoise(256, 3);
  const rough = makeNoise(64, 9);
  const height = (x: number, y: number) =>
    fine(x, y) * 0.8 + rough((x / size) * 64, (y / size) * 64) * 0.2;
  return data(size, size, (x, y) => {
    const dx = height(x + 1, y) - height(x - 1, y);
    const dy = height(x, y + 1) - height(x, y - 1);
    return [128 - dx * 34, 128 - dy * 34, 255];
  });
};

/** Oiled oak: its colour, and how rough it is, along one long board. */
export const makeOak = () => {
  const [width, height] = [1024, 512];
  const wave = makeNoise(8, 21);
  const pore = makeNoise(256, 5);
  const streak = makeNoise(64, 13);
  const dark = new Color("#8f5f35");
  const light = new Color("#cf9f69");
  // Worked out once for each point, and once for each colour.
  const tones = new Float32Array(width * height);
  const pores = new Uint8Array(width * height);
  for (let i = 0, y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++, i++) {
      const u = x / width;
      const bend = wave(u * 8, v * 8) * 1.6 + wave(u * 8 + 3, v * 16) * 0.5;
      const rings = 0.5 + 0.5 * Math.sin((v * 14 + bend) * 2 * Math.PI);
      tones[i] = 0.5 * rings * rings + 0.5 * streak(u * 4, v * 64 * 3);
      pores[i] = pore(u * 24, v * 256) > 0.8 ? 1 : 0;
    }
  }
  const colors = Array.from({ length: 256 }, (_, i): [number, number, number] => {
    const { r, g, b } = new Color().lerpColors(light, dark, i / 255).convertLinearToSRGB();
    return [r * 255, g * 255, b * 255];
  });
  const map = data(width, height, (x, y) => {
    const i = y * width + x;
    return colors[Math.round(Math.min(tones[i] * 0.75 + pores[i] * 0.35, 1) * 255)];
  });
  map.colorSpace = SRGBColorSpace;
  const roughnessMap = data(width / 2, height / 2, (x, y) => {
    const i = (y * width + x) * 2;
    return [0, 150 + 50 * tones[i] + 40 * pores[i], 0];
  });
  return { map, roughnessMap };
};

/**
 * One line from the middle of a record to its edge. Quiet passages are
 * smoother, and between two songs the groove runs wide.
 */
export const makeGroove = (seed: number, gaps: number[]) => {
  const chance = makeChance(seed);
  const width = 1024;
  const loud = makeNoise(64, seed);
  const at = (x: number) => {
    const gap = gaps.some((place) => Math.abs(place - x / width) < 0.0035);
    return {
      rough: gap ? 0.25 : 0.5 + 0.28 * loud((x / width) * 60, 1) + 0.12 * chance(),
      shade: gap ? 0.62 : 0.82 + 0.18 * loud((x / width) * 46, 7),
    };
  };
  const line = Array.from({ length: width }, (_, x) => at(x));
  return {
    map: data(width, 4, (x) => [255 * line[x].shade, 255 * line[x].shade, 255 * line[x].shade]),
    roughnessMap: data(width, 4, (x) => [0, 255 * line[x].rough, 0]),
  };
};

/** Lit marks around the rim, as seen under the lamp. */
export const makeDots = () =>
  paint(2048, 64, (pen) => {
    pen.fillStyle = "#3a3a3c";
    pen.fillRect(0, 0, 2048, 64);
    pen.fillStyle = "#e9e7e2";
    for (let i = 0; i < 128; i++) {
      const x = i * 16 + 8;
      pen.beginPath();
      pen.roundRect(x - 4.6, 14, 9.2, 36, 4.6);
      pen.fill();
    }
  }, { repeat: true });

/** Fine rings, as left by turning metal on a lathe. */
export const makeBrushed = () => {
  const chance = makeChance(17);
  const rows = Float32Array.from({ length: 256 }, () => chance());
  return data(4, 256, (_, y) => [0, 120 + 80 * rows[y], 255]);
};

export const disposeAll = (textures: Iterable<Texture | null | undefined>) => {
  for (const texture of textures) texture?.dispose();
};
