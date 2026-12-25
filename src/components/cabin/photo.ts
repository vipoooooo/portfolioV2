import { develop } from "../badge/photo";
import { cover, type Picture } from "../booth/camera";
import type { Levels } from "../booth/develop";

/** A photo is square, so that it fits every shape of print. */
const SIZE = 900;

/** Takes the picture that is seen now, in colour. `levels` are of the room. */
export const takePhoto = ({ source, mirrored, raw, size }: Picture, levels: Levels) => {
  const photo = document.createElement("canvas");
  photo.width = photo.height = SIZE;
  const pen = photo.getContext("2d", { willReadFrequently: true });
  if (!pen) return photo;
  const part = cover(size(), [SIZE, SIZE]);
  if (mirrored) {
    pen.translate(SIZE, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(source, part.x, part.y, part.width, part.height, 0, 0, SIZE, SIZE);
  if (!raw) return photo;
  const picture = pen.getImageData(0, 0, SIZE, SIZE);
  const table = Uint8ClampedArray.from({ length: 256 }, (_, i) => develop(i / 255, levels) * 255);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) for (const k of [i, i + 1, i + 2]) data[k] = table[data[k]];
  pen.putImageData(picture, 0, 0);
  return photo;
};
