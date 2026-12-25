import { KEEP } from "./parts";

export type Photo = HTMLCanvasElement | HTMLImageElement;

/** Everything a visitor can choose for their print. */
export const SHAPES = { strip: "Strip", card: "Card", post: "Postcard" } as const;
export const FRAMES = {
  white: { paper: "#fbfaf7", ink: "#1d1b19", light: "#ffffff" },
  black: { paper: "#171615", ink: "#f6f2ea", light: "#ffffff" },
  pink: { paper: "#ffb7cf", ink: "#7d1238", light: "#ff8db4" },
  red: { paper: "#d8281f", ink: "#fff1e4", light: "#ff6a58" },
  butter: { paper: "#ffdf7e", ink: "#6a4100", light: "#ffd257" },
  green: { paper: "#3f7d5a", ink: "#f2f7e8", light: "#7fe0a6" },
  sky: { paper: "#a9d3f5", ink: "#123d63", light: "#7cc3ff" },
  lilac: { paper: "#c9b8f2", ink: "#38216f", light: "#b092ff" },
} as const;
export const FILMS = { colour: "Colour", warm: "Warm", cool: "Cool", mono: "Mono" } as const;
export const STICKERS = { none: "None", hearts: "Hearts", stars: "Stars", smiles: "Smiles", checks: "Checks" } as const;

export type Shape = keyof typeof SHAPES;
export type FrameName = keyof typeof FRAMES;
export type Film = keyof typeof FILMS;
export type Sticker = keyof typeof STICKERS;
export interface Design {
  shape: Shape;
  frame: FrameName;
  film: Film;
  sticker: Sticker;
}
export const FIRST: Design = { shape: "strip", frame: "white", film: "colour", sticker: "none" };

interface Spot {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** Dots of each print: 300 for every inch, on paper of 2 or 4 by 6. */
export const PRINTS: Record<Shape, { width: number; height: number; spots: Spot[]; foot: number }> = (() => {
  const grid = (width: number, height: number, columns: number, [edge, gap, foot]: number[]) => {
    const rows = KEEP / columns;
    const [w, h] = [(width - 2 * edge - (columns - 1) * gap) / columns, (height - edge - foot - (rows - 1) * gap) / rows];
    const spots = Array.from({ length: KEEP }, (_, i) => ({
      x: edge + (i % columns) * (w + gap), y: edge + Math.floor(i / columns) * (h + gap), width: w, height: h,
    }));
    return { width, height, spots, foot };
  };
  return {
    strip: grid(600, 1800, 1, [36, 24, 168]),
    card: grid(1200, 1800, 2, [54, 32, 210]),
    post: grid(1800, 1200, 2, [54, 32, 174]),
  };
})();

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
/** What a film makes of one dot; red, green and blue from 0 to 1. */
export const filmOf = (film: Film, r: number, g: number, b: number): [number, number, number] => {
  const grey = 0.3 * r + 0.59 * g + 0.11 * b;
  const curve = (v: number, much: number) => clamp(v + (v * v * (3 - 2 * v) - v) * much);
  if (film === "mono") {
    const tone = 0.02 + 0.97 * curve(grey, 0.75);
    return [tone, tone, clamp(tone * 0.985)];
  }
  const mix = (v: number, much: number) => grey + (v - grey) * much;
  // Sun on old paper: soft blacks, and light that turns to honey.
  if (film === "warm") return [clamp(0.05 + 0.97 * curve(mix(r, 0.92), 0.3) + 0.015), clamp(0.035 + 0.93 * curve(mix(g, 0.92), 0.3)), clamp(0.05 + 0.8 * curve(mix(b, 0.92), 0.3))];
  // A bright flash in a white room: pale skin, blue in the shade.
  if (film === "cool") return [clamp(0.03 + 0.94 * curve(mix(r, 0.86), 0.4)), clamp(0.05 + 0.96 * curve(mix(g, 0.86), 0.4)), clamp(0.1 + 0.93 * curve(mix(b, 0.86), 0.4))];
  return [clamp(curve(mix(r, 1.08), 0.25)), clamp(curve(mix(g, 1.08), 0.25)), clamp(curve(mix(b, 1.08), 0.25))];
};

/** A photo as that film would have seen it. */
export const develop = (photo: HTMLCanvasElement, film: Film) => {
  const made = document.createElement("canvas");
  [made.width, made.height] = [photo.width, photo.height];
  const pen = made.getContext("2d", { willReadFrequently: true });
  if (!pen) return photo;
  pen.drawImage(photo, 0, 0);
  const picture = pen.getImageData(0, 0, made.width, made.height);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = filmOf(film, data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
    data[i] = r * 255;
    data[i + 1] = g * 255;
    data[i + 2] = b * 255;
  }
  pen.putImageData(picture, 0, 0);
  return made;
};
