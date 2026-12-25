import { cover } from "../booth/camera";
import { drawLogo, LOGO } from "../badge/logo";
import { FRAMES, PRINTS, type Design, type Photo, type Sticker } from "./design";

type Pen = CanvasRenderingContext2D;

const heart = (pen: Pen) => {
  pen.beginPath();
  pen.moveTo(0, 0.42);
  pen.bezierCurveTo(-0.72, -0.05, -0.42, -0.62, 0, -0.24);
  pen.bezierCurveTo(0.42, -0.62, 0.72, -0.05, 0, 0.42);
  pen.fill();
};
const star = (pen: Pen) => {
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const [r, a] = [i % 2 ? 0.23 : 0.52, (i * Math.PI) / 5 - Math.PI / 2];
    pen.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  pen.closePath();
  pen.lineJoin = "round";
  pen.lineWidth = 0.1;
  pen.stroke();
  pen.fill();
};
const smile = (pen: Pen) => {
  pen.beginPath();
  pen.arc(0, 0, 0.46, 0, 7);
  pen.fill();
  pen.fillStyle = pen.strokeStyle = "#2b2118";
  for (const x of [-0.15, 0.15]) {
    pen.beginPath();
    pen.ellipse(x, -0.1, 0.045, 0.085, 0, 0, 7);
    pen.fill();
  }
  pen.lineWidth = 0.055;
  pen.lineCap = "round";
  pen.beginPath();
  pen.arc(0, 0.01, 0.27, 0.15 * Math.PI, 0.85 * Math.PI);
  pen.stroke();
};
/** One sticker around the middle, about as large as 1. */
export const drawSticker = (pen: Pen, kind: Sticker, ink: string) => {
  pen.fillStyle = pen.strokeStyle = ink;
  if (kind === "hearts") heart(pen);
  if (kind === "stars") star(pen);
  if (kind === "smiles") smile(pen);
};
const COLOURS: Record<Sticker, string[]> = {
  none: [], checks: [], hearts: ["#ff4f7b", "#ffffff", "#ff9dba"], stars: ["#ffcf3a", "#ffffff", "#ff8f3a"], smiles: ["#ffd93b", "#ffb0cc", "#a7dcff"],
};
/** Where stickers go: over the corners of the photos, never on a face. */
const LOOSE = [[0.03, 0.06, 1, -0.3], [0.95, 0.2, 0.62, 0.35], [0.05, 0.94, 0.7, 0.2], [0.96, 0.9, 0.95, -0.18]];

/** The paper of a print, with its photos, its stickers and its foot. */
export const drawPrint = (pen: Pen, { shape, frame, sticker }: Design, photos: (Photo | undefined)[], day: string) => {
  const { width, height, spots, foot } = PRINTS[shape];
  const { paper, ink } = FRAMES[frame];
  pen.save();
  pen.fillStyle = paper;
  pen.fillRect(0, 0, width, height);
  if (sticker === "checks") {
    const one = width / Math.round(width / 60);
    pen.fillStyle = ink;
    pen.globalAlpha = frame === "white" || frame === "black" ? 1 : 0.28;
    for (let y = 0; y * one < height; y++) for (let x = y % 2; x * one < width; x += 2) pen.fillRect(x * one, y * one, one, one);
    pen.globalAlpha = 1;
  }
  spots.forEach((spot, i) => {
    pen.save();
    pen.beginPath();
    pen.roundRect(spot.x, spot.y, spot.width, spot.height, 14);
    pen.clip();
    pen.fillStyle = "#cfccc6";
    pen.fillRect(spot.x, spot.y, spot.width, spot.height);
    const photo = photos[i];
    if (photo) {
      const part = cover([photo.width, photo.height], [spot.width, spot.height]);
      // Heads are in the upper half, so that is where less is cut off.
      pen.drawImage(photo, part.x, part.y * 0.8, part.width, part.height, spot.x, spot.y, spot.width, spot.height);
    }
    pen.restore();
  });
  const colours = COLOURS[sticker];
  if (colours.length)
    spots.forEach((spot, i) => {
      LOOSE.forEach(([u, v, size, turn], k) => {
        if ((i + k) % 2) return;
        pen.save();
        pen.translate(spot.x + u * spot.width, spot.y + v * spot.height);
        pen.rotate(turn);
        pen.scale(118 * size, 118 * size);
        pen.shadowColor = "rgb(0 0 0 / 0.22)";
        pen.shadowBlur = 10;
        pen.shadowOffsetY = 4;
        drawSticker(pen, sticker, colours[(i + k) % colours.length]);
        pen.restore();
      });
    });
  // The foot: whose booth it was, and the day.
  const middle = height - foot / 2 + (shape === "strip" ? 4 : 0);
  const long = shape === "strip" ? 270 : 330;
  const one = long / LOGO.width;
  const high = LOGO.height * one;
  const wide = shape === "strip" ? 330 : 400;
  if (sticker === "checks") {
    pen.fillStyle = paper;
    pen.beginPath();
    pen.roundRect(width / 2 - wide / 2, middle - foot * 0.36, wide, foot * 0.72, 16);
    pen.fill();
  }
  pen.save();
  pen.translate(width / 2 - long / 2, middle - high * 0.95);
  pen.scale(one, one);
  drawLogo(pen, 0, 0, ink);
  pen.restore();
  pen.fillStyle = ink;
  pen.globalAlpha = 0.8;
  pen.font = "500 30px Inter, sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  pen.fillText(day, width / 2, middle + high * 0.05 + 46);
  pen.restore();
};
