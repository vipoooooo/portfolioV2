import { makeChance } from "../player/looks";
import { cover, type Picture } from "./camera";
import { cubeOf, SIDE, type Film } from "./films";
import type { Photo } from "./scene";
import { drawStrip, LARGE, STRIP_PICTURE } from "./strip";

/** The darkest and the brightest that count, from 0 to 1. */
export type Levels = [dark: number, bright: number];
export const PLAIN: Levels = [0, 1];
/** The same light, for a film with one ink and for one in colour. */
export interface Light {
  hard: Levels;
  soft: Levels;
}
export const EVEN: Light = { hard: PLAIN, soft: PLAIN };
export const levelsFor = ({ hard }: Film, light: Light) => (hard ? light.hard : light.soft);

/**
 * How much is left out at the dark and at the bright end, and the shortest span
 * that is stretched; with less a dark room turns into noise. Black and white
 * takes a lot. In colour it would burn out faces and make the noise colourful.
 */
const HARD = { dark: 0.03, bright: 0.95, span: 0.42 };
export const SOFT = { dark: 0.004, bright: 0.997, span: 0.64 };

/**
 * Finds the light in a picture from how often each brightness is there, so
 * that a face in a dim room gets the black and the white of a real booth.
 */
export const levelsOf = (counts: ArrayLike<number>, kind = HARD): Levels => {
  const all = Array.from(counts).reduce((sum, count) => sum + count, 0);
  const reach = (part: number) => {
    let sum = 0;
    for (let i = 0; i < counts.length; i++) if ((sum += counts[i]) >= all * part) return i / (counts.length - 1);
    return 1;
  };
  if (!all) return PLAIN;
  const [dark, bright] = [reach(kind.dark), reach(kind.bright)];
  const span = Math.max(bright - dark, kind.span);
  const low = Math.min(Math.max((dark + bright - span) / 2, 0), 1 - span);
  return [Math.min(low, dark), Math.min(low, dark) + span];
};
const lightOf = (counts: ArrayLike<number>): Light => ({ hard: levelsOf(counts), soft: levelsOf(counts, SOFT) });

/** Looks at a thumbnail of what is behind the glass. */
const makeMeter = () => {
  const [width, height] = [36, 48];
  const small = document.createElement("canvas");
  [small.width, small.height] = [width, height];
  const pen = small.getContext("2d", { willReadFrequently: true });
  return (sitter: Picture): Light => {
    if (!pen || !sitter.raw) return EVEN;
    const part = cover(sitter.size(), [width, height]);
    pen.drawImage(sitter.source, part.x, part.y, part.width, part.height, 0, 0, width, height);
    const { data } = pen.getImageData(0, 0, width, height);
    const counts = new Uint16Array(64);
    for (let i = 0; i < data.length; i += 4)
      counts[Math.min(Math.floor((data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 4), 63)] += 1;
    return lightOf(counts);
  };
};

/** Measures twice a second, and follows slowly what it finds. */
export const makeExposure = () => {
  const measure = makeMeter();
  let light = EVEN;
  let found = EVEN;
  let measured = -Infinity;
  return {
    get light() {
      return light;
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
      const near = (from: Levels, to: Levels): Levels => [from[0] + (to[0] - from[0]) * ease, from[1] + (to[1] - from[1]) * ease];
      light = { hard: near(light.hard, found.hard), soft: near(light.soft, found.soft) };
      return light;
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
  pen.imageSmoothingQuality = "high";
  if (sitter.mirrored) {
    pen.translate(photo.width, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(sitter.source, part.x, part.y, part.width, part.height, 0, 0, photo.width, photo.height);
  return photo;
};

/**
 * Changes the colours of a picture into those of a film, with its grain, some
 * rows at a time. It goes over every dot, so nothing is made anew inside.
 */
const makeBath = ({ data, width, height }: ImageData, film: Film, [dark, bright]: Levels, shot: number) => {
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
  const { grain } = film;
  return (from: number, to: number) => {
    // Grain is a little larger than a dot, so every speck reaches the next one.
    let speck = 0;
    for (let i = from * width * 4, y = from; y < Math.min(to, height); y++) {
      const v = y / height - 0.5;
      for (let x = 0; x < width; x++, i += 4) {
        speck = speck * 0.45 + (chance() + chance() - 1) * 0.8;
        const u = x / width - 0.5;
        const corner = 1 - 0.5 * Math.max(u * u + v * v - 0.12, 0);
        const r = parts[data[i]];
        const g = parts[data[i + 1]];
        const b = parts[data[i + 2]];
        const start = steps[data[i]] * R + steps[data[i + 1]] * G + steps[data[i + 2]] * B;
        for (let k = 0; k < 3; k++) {
          const at = start + k;
          const near = (cube[at] * (1 - r) + cube[at + R] * r) * (1 - g) + (cube[at + G] * (1 - r) + cube[at + G + R] * r) * g;
          const far = (cube[at + B] * (1 - r) + cube[at + B + R] * r) * (1 - g) + (cube[at + B + G] * (1 - r) + cube[at + B + G + R] * r) * g;
          data[i + k] = (near * (1 - b) + far * b) * corner + speck * grain;
        }
      }
    }
  };
};

export const develop = (picture: ImageData, film: Film, levels: Levels, shot: number) => {
  makeBath(picture, film, levels, shot)(0, picture.height);
  return picture;
};

const openPhoto = (raw: HTMLCanvasElement) => {
  const photo = document.createElement("canvas");
  [photo.width, photo.height] = [raw.width, raw.height];
  const picture = raw.getContext("2d", { willReadFrequently: true })?.getImageData(0, 0, raw.width, raw.height);
  return { photo, picture, finish: () => void (picture && photo.getContext("2d")?.putImageData(picture, 0, 0)) };
};

/** A photo on the paper of a film. `raw` stays as it is, for another film. */
export const printOn = (film: Film, raw: HTMLCanvasElement, light: Light, shot: number) => {
  const { photo, picture, finish } = openPhoto(raw);
  if (picture) develop(picture, film, levelsFor(film, light), shot);
  finish();
  return photo;
};

/** So many rows of a large photo are done at once, so that nothing stops moving. */
const ROWS = 120;
const breathe = () => new Promise((done) => setTimeout(done));

/** The strip to take home, large, and made bit by bit. */
export const makeKeepsake = async (film: Film, photos: Pick<Photo, "raw" | "light">[]) => {
  const papers: HTMLCanvasElement[] = [];
  for (const [i, { raw, light }] of photos.entries()) {
    const { photo, picture, finish } = openPhoto(raw);
    if (picture) {
      const wash = makeBath(picture, film, levelsFor(film, light), i + 1);
      for (let row = 0; row < raw.height; row += ROWS) {
        wash(row, row + ROWS);
        await breathe();
      }
    }
    finish();
    papers.push(photo);
  }
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = STRIP_PICTURE.map((dots) => dots * LARGE);
  const pen = sheet.getContext("2d");
  if (!pen) return sheet;
  pen.scale(LARGE, LARGE);
  drawStrip(pen, (_, shot, [width, height]) => pen.drawImage(papers[shot], 0, 0, width, height));
  return sheet;
};
