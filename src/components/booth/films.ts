type Rgb = [number, number, number];

export interface Film {
  id: string;
  name: string;
  /** What the machine says about it. Short, or it does not fit on the sign. */
  text: string;
  /** How rough the paper looks. */
  grain: number;
  /** It has one ink, so it takes the full contrast of a real booth. */
  hard?: boolean;
  /** What becomes of a colour. All from 0 to 1. */
  from: (light: Rgb) => Rgb;
}

const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Black and white with deep blacks and bright faces, as from a real booth.
 * From 0 to 1.
 */
export const toneOf = (light: number) => {
  const soft = light * light * (3 - 2 * light);
  return 0.03 + 0.95 * Math.min(light + (soft - light) * 0.75, 1) ** 0.92;
};
const greyOf = ([r, g, b]: Rgb) => toneOf(r * 0.3 + g * 0.59 + b * 0.11);

const straight = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const curved = (v: number) => {
  const light = clamp(v);
  return light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;
};

/** Lightness and two axes of colour, the way an eye sees them (OKLab). */
const toEye = (light: Rgb): Rgb => {
  const [r, g, b] = light.map(straight);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const fromEye = ([L, a, b]: Rgb): Rgb => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    curved(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    curved(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    curved(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

/** Where a colour is on the wheel, in degrees. */
const [RED, SKIN, GREEN, CYAN, BLUE] = [27, 52, 145, 200, 255];
/**
 * What happens to one range of colours: its middle, how wide it is, how much
 * colour it keeps, how far it turns, and how much lighter it gets.
 */
type Band = [hue: number, wide: number, keeps: number, turn: number, light: number];

interface Recipe {
  /** Steeper in the middle when it is more than 0. */
  contrast: number;
  bright?: number;
  /** The darkest and the lightest that the paper can be. */
  black?: number;
  white?: number;
  colour: number;
  bands?: Band[];
  /** A tint for the shadows, and one for the bright parts. */
  low?: [number, number];
  high?: [number, number];
}

const inColour =
  ({ contrast, bright = 0, black = 0, white = 1, colour, bands = [], low = [0, 0], high = [0, 0] }: Recipe) =>
  (light: Rgb): Rgb => {
    const [seen, a, b] = toEye(light);
    const hue = (Math.atan2(b, a) * 180) / Math.PI;
    const much = Math.hypot(a, b);
    let [keeps, turn, lift] = [colour, 0, 0];
    for (const [at, wide, kept, by, up] of bands) {
      const off = Math.abs(((hue - at + 540) % 360) - 180);
      // Greys have no range, so they stay out of it.
      const part = Math.exp(-((off / wide) ** 2)) * Math.min(much / 0.05, 1);
      keeps *= mix(1, kept, part);
      turn += by * part;
      lift += up * part * Math.min(much / 0.12, 1);
    }
    let L = clamp(seen + lift);
    const steep = L * L * (3 - 2 * L);
    L = clamp(L + (steep - L) * contrast + bright * 4 * L * (1 - L));
    const [dark, shine] = [(1 - L) ** 1.6, L ** 1.8];
    // Nothing glows more than ink can.
    const ink = (much * keeps) / (1 + Math.max(much * keeps - 0.2, 0) * 1.5);
    const way = ((hue + turn) * Math.PI) / 180;
    return fromEye([
      mix(black, white, L),
      ink * Math.cos(way) + low[0] * dark + high[0] * shine,
      ink * Math.sin(way) + low[1] * dark + high[1] * shine,
    ]);
  };

/** One tone, from a dark ink over a middle one to the paper. */
const toned = (inks: Rgb[]) => (light: Rgb): Rgb => {
  const grey = greyOf(light) * 2;
  const from = grey < 1 ? 0 : 1;
  return inks[from].map((ink, k) => mix(ink, inks[from + 1][k], grey - from) / 255) as Rgb;
};

/** They go around the dial like the hours, with the first one at the top. */
export const FILMS: Film[] = [
  {
    id: "mono", name: "Mono", text: "How it all began", grain: 15, hard: true,
    from: (light) => {
      const grey = greyOf(light);
      return [grey, grey, grey];
    },
  },
  { id: "true", name: "True", text: "Just as it is", grain: 5, from: inColour({ contrast: 0.35, bright: 0.02, colour: 1.08 }) },
  {
    id: "soft", name: "Soft", text: "Kind to skin", grain: 4,
    from: inColour({
      contrast: 0.05, bright: 0.075, black: 0.05, colour: 0.95,
      bands: [[SKIN, 28, 0.92, -5, 0.02], [BLUE, 40, 0.9, 0, 0.03]],
      low: [0.004, -0.004], high: [0.004, 0.001],
    }),
  },
  {
    id: "vivid", name: "Vivid", text: "Loud and bright", grain: 5,
    from: inColour({
      contrast: 0.75, colour: 1.34,
      bands: [[SKIN, 24, 0.86, 0, 0], [CYAN, 40, 0.86, 4, -0.02], [GREEN, 40, 1.05, -4, -0.02], [BLUE, 40, 1.05, 6, -0.03]],
      low: [0.002, -0.006],
    }),
  },
  {
    id: "chrome", name: "Chrome", text: "Old magazine", grain: 8,
    from: inColour({
      contrast: 0.7, bright: -0.01, black: 0.03, white: 0.97, colour: 0.68,
      bands: [[RED, 25, 1.1, 6, -0.03], [BLUE, 45, 1.05, -16, -0.04], [GREEN, 40, 0.8, -12, -0.02]],
      low: [-0.008, -0.004], high: [-0.002, 0.006],
    }),
  },
  {
    id: "print", name: "Print", text: "Corner-lab snapshot", grain: 11,
    from: inColour({
      contrast: 0.95, bright: 0.015, black: 0.05, white: 0.98, colour: 0.95,
      bands: [[RED, 25, 1.15, -4, -0.03], [GREEN, 45, 0.85, 22, -0.05], [CYAN, 40, 0.95, -8, -0.03], [BLUE, 40, 0.85, -12, -0.03]],
      low: [-0.022, 0], high: [0.009, 0.006],
    }),
  },
  {
    id: "amber", name: "Amber", text: "Late sun", grain: 9,
    from: inColour({
      contrast: 0.35, bright: 0.01, black: 0.045, white: 0.97, colour: 1,
      bands: [[SKIN, 30, 1.08, 5, 0], [BLUE, 45, 0.7, -14, -0.01], [GREEN, 40, 0.85, -14, 0]],
      low: [0.012, 0.008], high: [0.007, 0.03],
    }),
  },
  {
    id: "cinema", name: "Cinema", text: "Film still", grain: 7,
    from: inColour({
      contrast: -0.05, bright: -0.025, black: 0.09, white: 0.93, colour: 0.7,
      bands: [[GREEN, 50, 0.85, 8, 0], [BLUE, 45, 0.9, -12, 0]],
      low: [-0.016, -0.006], high: [-0.003, 0.012],
    }),
  },
  {
    id: "faded", name: "Faded", text: "Forty years in a drawer", grain: 12,
    from: inColour({
      contrast: 0.15, bright: 0.03, black: 0.17, white: 0.95, colour: 0.72,
      bands: [[BLUE, 50, 0.6, -20, 0.03], [GREEN, 45, 0.6, -10, 0]],
      low: [0.035, -0.012], high: [0.014, 0.034],
    }),
  },
  {
    id: "sepia", name: "Sepia", text: "Like your grandparents", grain: 14, hard: true,
    from: toned([[36, 23, 15], [156, 118, 86], [252, 240, 220]]),
  },
];
/** The one that is in the machine when someone comes. */
export const FIRST = FILMS.findIndex(({ id }) => id === "soft");

/** So many steps a cube has along each side. */
export const SIDE = 33;
const cubes = new Map<Film, Uint8Array<ArrayBuffer>>();

/**
 * All colours of a film, worked out once: red goes along, then green, then blue.
 * The glass and the paper both read from it, so what someone sees is what gets
 * printed.
 */
export const cubeOf = (film: Film) => {
  const known = cubes.get(film);
  if (known) return known;
  const cube = new Uint8Array(SIDE ** 3 * 4).fill(255);
  for (let i = 0; i < SIDE ** 3; i++) {
    const at = [i % SIDE, Math.floor(i / SIDE) % SIDE, Math.floor(i / SIDE ** 2)];
    film.from(at.map((step) => step / (SIDE - 1)) as Rgb).forEach((v, k) => (cube[i * 4 + k] = Math.round(v * 255)));
  }
  cubes.set(film, cube);
  return cube;
};
