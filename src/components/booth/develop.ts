import { makeChance } from "../player/looks";
import { cover, type Picture } from "./camera";
import { cubeOf, SIDE, type Film } from "./films";

/** The darkest and the brightest that count, from 0 to 1. */
export type Levels = [dark: number, bright: number];
export const PLAIN: Levels = [0, 1];
/** Never stretched more than this, or a dark room turns into noise. */
const SPAN = 0.42;

/**
 * Finds the light in a picture from how often each brightness is there, so
 * that a face in a dim room gets the black and the white of a real booth.
 */
export const levelsOf = (counts: ArrayLike<number>): Levels => {
  const all = Array.from(counts).reduce((sum, count) => sum + count, 0);
  const reach = (part: number) => {
    let sum = 0;
    for (let i = 0; i < counts.length; i++) if ((sum += counts[i]) >= all * part) return i / (counts.length - 1);
    return 1;
  };
  if (!all) return PLAIN;
  const [dark, bright] = [reach(0.03), reach(0.95)];
  const span = Math.max(bright - dark, SPAN);
  const low = Math.min(Math.max((dark + bright - span) / 2, 0), 1 - span);
  return [Math.min(low, dark), Math.min(low, dark) + span];
};

/** Looks at a thumbnail of what is behind the glass. */
const makeMeter = () => {
  const [width, height] = [36, 48];
  const small = document.createElement("canvas");
  [small.width, small.height] = [width, height];
  const pen = small.getContext("2d", { willReadFrequently: true });
  return (sitter: Picture): Levels => {
    if (!pen || !sitter.raw) return PLAIN;
    const part = cover(sitter.size(), [width, height]);
    pen.drawImage(sitter.source, part.x, part.y, part.width, part.height, 0, 0, width, height);
    const { data } = pen.getImageData(0, 0, width, height);
    const counts = new Uint16Array(64);
    for (let i = 0; i < data.length; i += 4)
      counts[Math.min(Math.floor((data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 4), 63)] += 1;
    return levelsOf(counts);
  };
};

/** Measures twice a second, and follows slowly what it finds. */
export const makeExposure = () => {
  const measure = makeMeter();
  let levels: Levels = PLAIN;
  let found: Levels = PLAIN;
  let measured = -Infinity;
  return {
    get levels() {
      return levels;
    },
    /** Someone new sits down: the next look counts at once. */
    restart: () => {
      measured = -Infinity;
    },
    follow: (sitter: Picture, seconds: number, now: number) => {
      const ease = measured === -Infinity ? 1 : 1 - Math.exp(-3 * seconds);
      if (now - measured > 500) {
        measured = now;
        found = measure(sitter);
      }
      levels = [levels[0] + (found[0] - levels[0]) * ease, levels[1] + (found[1] - levels[1]) * ease];
      return levels;
    },
  };
};

/** Takes the picture that is seen now, as large as a frame of the strip. */
export const takePhoto = (sitter: Picture, [width, height]: number[]) => {
  const photo = document.createElement("canvas");
  [photo.width, photo.height] = [Math.round(width), Math.round(height)];
  const pen = photo.getContext("2d", { willReadFrequently: true });
  if (!pen) return photo;
  const part = cover(sitter.size(), [width, height]);
  if (sitter.mirrored) {
    pen.translate(photo.width, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(sitter.source, part.x, part.y, part.width, part.height, 0, 0, photo.width, photo.height);
  return photo;
};

/**
 * Changes the colours of a picture into those of a film, with its grain. This
 * goes over every dot while the dial turns, so nothing is made anew inside.
 */
export const develop = (picture: ImageData, film: Film, [dark, bright]: Levels, shot: number) => {
  const { data, width, height } = picture;
  const cube = cubeOf(film);
  const chance = makeChance(900 + shot);
  /** For every light a dot can have: its step in the cube, and how far it is to the next one. */
  const steps = new Uint8Array(256);
  const parts = new Float32Array(256);
  for (let light = 0; light < 256; light++) {
    const at = Math.min(Math.max((light / 255 - dark) / (bright - dark), 0), 1) * (SIDE - 1);
    steps[light] = Math.min(Math.floor(at), SIDE - 2);
    parts[light] = at - steps[light];
  }
  // One step on in red, in green and in blue.
  const [R, G, B] = [4, 4 * SIDE, 4 * SIDE * SIDE];
  // Grain is a little larger than a dot, so every speck reaches the next one.
  let speck = 0;
  for (let i = 0, y = 0; y < height; y++) {
    const v = y / height - 0.5;
    for (let x = 0; x < width; x++, i += 4) {
      speck = speck * 0.45 + (chance() + chance() - 1) * 0.8;
      const u = x / width - 0.5;
      const corner = 1 - 0.5 * Math.max(u * u + v * v - 0.12, 0);
      const r = parts[data[i]];
      const g = parts[data[i + 1]];
      const b = parts[data[i + 2]];
      const from = steps[data[i]] * R + steps[data[i + 1]] * G + steps[data[i + 2]] * B;
      for (let k = 0; k < 3; k++) {
        const at = from + k;
        const near = (cube[at] * (1 - r) + cube[at + R] * r) * (1 - g) + (cube[at + G] * (1 - r) + cube[at + G + R] * r) * g;
        const far = (cube[at + B] * (1 - r) + cube[at + B + R] * r) * (1 - g) + (cube[at + B + G] * (1 - r) + cube[at + B + G + R] * r) * g;
        data[i + k] = (near * (1 - b) + far * b) * corner + speck * film.grain;
      }
    }
  }
  return picture;
};

/** A photo on the paper of a film. `raw` stays as it is, for another film. */
export const printOn = (film: Film, raw: HTMLCanvasElement, levels: Levels, shot: number) => {
  const photo = document.createElement("canvas");
  [photo.width, photo.height] = [raw.width, raw.height];
  const from = raw.getContext("2d", { willReadFrequently: true });
  if (from) photo.getContext("2d")?.putImageData(develop(from.getImageData(0, 0, raw.width, raw.height), film, levels, shot), 0, 0);
  return photo;
};
