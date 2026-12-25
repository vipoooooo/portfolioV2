import { cover, type Picture } from "../booth/camera";
import type { Levels } from "../booth/develop";
import { HEAD } from "./portrait";
import { PLACES } from "./sizes";

/** Dots of a photo. It is shaped like its place on the card. */
export const PHOTO = {
  width: 1070,
  height: Math.round((1070 * PLACES.photo.height) / PLACES.photo.width),
};
/** The camera sees more room than a card needs. */
const CLOSER = 1.22;

/** The part of the camera's picture that gets on the card. */
export const part = (size: number[]) => {
  const whole = cover(size, [PHOTO.width, PHOTO.height]);
  const [width, height] = [whole.width / CLOSER, whole.height / CLOSER];
  return { x: whole.x + (whole.width - width) / 2, y: whole.y + (whole.height - height) / 2, width, height };
};

type Pen = CanvasRenderingContext2D;
/** Draws who sits there, like a mirror, as large as `width` by `height`. */
export const drawSitter = (pen: Pen, { source, mirrored, size }: Picture, [width, height]: number[]) => {
  const { x, y, width: wide, height: tall } = part(size());
  pen.save();
  if (mirrored) {
    pen.translate(width, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(source, x, y, wide, tall, 0, 0, width, height);
  pen.restore();
};

const makeSheet = (width: number, height: number) => {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [width, height];
  return sheet;
};

/** A little brighter and clearer, as a good passport photo. `levels` are of the room. */
export const develop = (value: number, [dark, bright]: Levels) => {
  const even = Math.min(Math.max((value - dark) / (bright - dark), 0), 1);
  // Only partly, or every photo in the evening would look like noon.
  const light = value + (even - value) * 0.35;
  const curve = light * light * (3 - 2 * light);
  return Math.min((light + (curve - light) * 0.12) ** 0.96, 1);
};

export const takePhoto = (sitter: Picture, levels: Levels) => {
  const photo = makeSheet(PHOTO.width, PHOTO.height);
  const pen = photo.getContext("2d", { willReadFrequently: true });
  if (!pen) return photo;
  drawSitter(pen, sitter, [photo.width, photo.height]);
  const picture = pen.getImageData(0, 0, photo.width, photo.height);
  const table = Uint8ClampedArray.from({ length: 256 }, (_, i) => develop(i / 255, levels) * 255);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = table[data[i]];
    data[i + 1] = table[data[i + 1]];
    data[i + 2] = table[data[i + 2]];
  }
  pen.putImageData(picture, 0, 0);
  return photo;
};

/** Where the person is in a mask, as parts of its size, or nothing. */
export interface Found {
  top: number;
  left: number;
  right: number;
  /** How much of the picture they fill. */
  much: number;
}
export const measure = (alpha: ArrayLike<number>, width: number, height: number): Found | null => {
  let [top, left, right, sum] = [height, width, 0, 0];
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] < 128) continue;
      row++;
      // Shoulders say little about where the head is.
      if (y < height * 0.62) [left, right] = [Math.min(left, x), Math.max(right, x)];
    }
    sum += row;
    if (row > width * 0.03) top = Math.min(top, y);
  }
  const much = sum / (width * height);
  if (much < 0.06 || top === height || right <= left) return null;
  return { top: top / height, left: left / width, right: right / width, much };
};

/** How to move and enlarge the photo, so that the head is where it belongs. */
export const settle = ({ top }: Found) => {
  // From the hair to the lower edge there have to be shoulders, never a gap.
  const scale = Math.min(Math.max((1 - HEAD.top) / (1 - top), 1), 1.5);
  return { scale, y: 1 - scale };
};

const SMALL = [96, Math.round((96 * PHOTO.height) / PHOTO.width)] as const;

/** Only the person, on clear ground; nothing if nobody was found. */
export const cutOut = (photo: HTMLCanvasElement, mask: HTMLCanvasElement): HTMLCanvasElement | null => {
  const small = makeSheet(...SMALL);
  const eye = small.getContext("2d", { willReadFrequently: true });
  const sheet = makeSheet(photo.width, photo.height);
  const pen = sheet.getContext("2d");
  if (!eye || !pen) return null;
  eye.drawImage(mask, 0, 0, ...SMALL);
  const { data } = eye.getImageData(0, 0, ...SMALL);
  const found = measure(data.filter((_, i) => i % 4 === 3), ...SMALL);
  if (!found) return null;
  const { scale, y } = settle(found);
  const middle = (found.left + found.right) / 2;
  // Never so far that the edge of the photo would cut through a shoulder.
  const x = Math.min(Math.max(HEAD.x - middle * scale, 1 - scale), 0);
  const place = [x * sheet.width, y * sheet.height, sheet.width * scale, sheet.height * scale] as const;
  pen.drawImage(mask, ...place);
  pen.globalCompositeOperation = "source-in";
  pen.drawImage(photo, ...place);
  return sheet;
};

/** The whole photo, if the person cannot be cut out: it fades into the card. */
export const fadeOut = (photo: HTMLCanvasElement) => {
  const sheet = makeSheet(photo.width, photo.height);
  const pen = sheet.getContext("2d");
  if (!pen) return photo;
  pen.drawImage(photo, 0, 0);
  pen.globalCompositeOperation = "destination-in";
  const fade = pen.createLinearGradient(0, 0, 0, sheet.height * 0.2);
  fade.addColorStop(0, "rgb(0 0 0 / 0)");
  fade.addColorStop(1, "#000000");
  pen.fillStyle = fade;
  pen.fillRect(0, 0, sheet.width, sheet.height);
  return sheet;
};
