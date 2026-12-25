type Pen = CanvasRenderingContext2D;

const SIZE = 480;
/** Where the head is in the photo, as parts of its size. */
const HEAD = { x: 0.492, y: 0.33 };

interface Sitting {
  wall: string;
  /** Where the head is in the print, as parts of its size. */
  x: number;
  y: number;
  /** How wide the photo is, in widths of the print. */
  size: number;
  /** The booth shows people as a mirror does, and some print that. */
  mirrored?: boolean;
}
/** One photo of Viphou, taken from near and far before eight sheets of paper. */
const SITTINGS: Sitting[] = [
  { wall: "#f3c5d3", x: 0.5, y: 0.42, size: 1.12 },
  { wall: "#bfe0f2", x: 0.4, y: 0.47, size: 1.34, mirrored: true },
  { wall: "#ffe39a", x: 0.52, y: 0.5, size: 1.72 },
  { wall: "#d8cdf6", x: 0.6, y: 0.44, size: 1.22 },
  { wall: "#e9e4da", x: 0.5, y: 0.5, size: 1.5, mirrored: true },
  { wall: "#c8e6c4", x: 0.42, y: 0.43, size: 1.16 },
  { wall: "#f6b9a4", x: 0.55, y: 0.48, size: 1.42, mirrored: true },
  { wall: "#cfd8e8", x: 0.48, y: 0.46, size: 1.28 },
];

const drawSitting = (pen: Pen, { wall, x, y, size, mirrored }: Sitting, viphou: CanvasImageSource) => {
  pen.save();
  pen.scale(SIZE, SIZE);
  const light = pen.createRadialGradient(0.42, 0.3, 0.05, 0.5, 0.5, 0.85);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.45, wall);
  light.addColorStop(1, wall);
  pen.fillStyle = light;
  pen.fillRect(0, 0, 1, 1);
  pen.translate(x, y);
  if (mirrored) pen.scale(-1, 1);
  pen.imageSmoothingQuality = "high";
  pen.drawImage(viphou, -HEAD.x * size, -HEAD.y * size, size, size);
  pen.restore();
};

/** The photos on the prints that hang on the outside before anyone was there. */
export const makeSamples = (viphou: CanvasImageSource) =>
  SITTINGS.map((sitting) => {
    const photo = document.createElement("canvas");
    photo.width = photo.height = SIZE;
    const pen = photo.getContext("2d");
    if (pen) drawSitting(pen, sitting, viphou);
    return photo;
  });
