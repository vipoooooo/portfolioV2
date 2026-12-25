import { cover, type Picture } from "../booth/camera";
import { FRAMES, PRINTS, type Design } from "./design";
import type { Phase } from "./run";

type Pen = CanvasRenderingContext2D;

/** What the upper screen shows at one moment. */
export interface Upper {
  phase: Phase;
  count: number;
  /** Who is there, or the photo that was just taken. */
  sitter: Picture | null;
  /** The print as it would be now, and what was chosen for it. */
  print: HTMLCanvasElement;
  design: Design;
  /** How far that print has come in, from 0 to 1. */
  come: number;
}

const mix = (colour: string, white: number) => {
  const part = (i: number) => parseInt(colour.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(part(i) + (255 - part(i)) * white)).join(" ")})`;
};

/** A print in the middle, on a wall in its own colour. */
const drawWall = (pen: Pen, [width, height]: number[], { print, design, come }: Upper) => {
  const { light } = FRAMES[design.frame];
  const plain = design.frame === "white" || design.frame === "black";
  const wall = pen.createRadialGradient(width / 2, height * 0.4, 0, width / 2, height / 2, height);
  wall.addColorStop(0, plain ? "#fbf9f5" : mix(light, 0.72));
  wall.addColorStop(1, plain ? "#ddd8cf" : mix(light, 0.3));
  pen.fillStyle = wall;
  pen.fillRect(0, 0, width, height);
  const paper = PRINTS[design.shape];
  const one = Math.min((height * 0.88) / paper.height, (width * 0.88) / paper.width);
  pen.save();
  pen.translate(width / 2, height / 2 + (1 - come) * height * 0.06);
  pen.scale(one, one);
  pen.globalAlpha = come;
  pen.shadowColor = "rgb(40 25 10 / 0.35)";
  pen.shadowBlur = 40;
  pen.shadowOffsetY = 14;
  pen.fillRect(-paper.width / 2, -paper.height / 2, paper.width, paper.height);
  pen.shadowColor = "transparent";
  pen.drawImage(print, -paper.width / 2, -paper.height / 2, paper.width, paper.height);
  pen.restore();
};

/** Like a mirror, with the number that is counted over it. */
const drawMirror = (pen: Pen, [width, height]: number[], { source, size, mirrored }: Picture, count: number) => {
  const part = cover(size(), [width, height]);
  pen.save();
  if (mirrored) {
    pen.translate(width, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(source, part.x, part.y, part.width, part.height, 0, 0, width, height);
  pen.restore();
  if (!count) return;
  // High up, so that it is close to the camera and never on a face.
  const [x, y, r] = [width / 2, height * 0.15, height * 0.105];
  pen.beginPath();
  pen.arc(x, y, r, 0, 7);
  pen.fillStyle = "rgb(255 255 255 / 0.94)";
  pen.fill();
  pen.fillStyle = "#1b1917";
  pen.font = `700 ${r * 1.25}px Inter, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(String(count), x, y + r * 0.06);
};

/** Draws the upper screen for this moment. */
export const drawUpper = (pen: Pen, upper: Upper) => {
  const size = [pen.canvas.width, pen.canvas.height];
  if (upper.phase === "posing" && upper.sitter) return drawMirror(pen, size, upper.sitter, upper.count);
  drawWall(pen, size, upper);
};
