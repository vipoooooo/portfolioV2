import { makeChance } from "../player/looks";
import { cover, type Picture } from "./camera";

/**
 * Black and white with deep blacks and bright faces, as from a real booth.
 * The glass does the same in a shader (see `onGlass`), so that what someone
 * sees is what gets printed. Both from 0 to 1.
 */
export const toneOf = (light: number) => {
  const soft = light * light * (3 - 2 * light);
  return 0.03 + 0.95 * Math.min(light + (soft - light) * 0.75, 1) ** 0.92;
};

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

const GRAIN = 15;

/** Takes the picture that is seen now, as large as a frame of the strip. */
export const takePhoto = (sitter: Picture, [width, height]: number[], shot: number, [dark, bright] = PLAIN) => {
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

  const picture = pen.getImageData(0, 0, photo.width, photo.height);
  const { data } = picture;
  const chance = makeChance(900 + shot);
  // Grain is a little larger than a dot, so every speck reaches the next one.
  let speck = 0;
  for (let i = 0; i < data.length; i += 4) {
    speck = speck * 0.45 + (chance() + chance() - 1) * 0.8;
    const [x, y] = [((i / 4) % photo.width) / photo.width - 0.5, Math.floor(i / 4 / photo.width) / photo.height - 0.5];
    const grey = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
    const light = Math.min(Math.max((grey - dark) / (bright - dark), 0), 1);
    const corner = 1 - 0.5 * Math.max(x * x + y * y - 0.12, 0);
    data[i] = data[i + 1] = data[i + 2] = (sitter.raw ? toneOf(light) : light) * corner * 255 + speck * GRAIN;
  }
  pen.putImageData(picture, 0, 0);
  return photo;
};
