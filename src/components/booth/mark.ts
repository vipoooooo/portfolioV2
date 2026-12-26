import { CanvasTexture } from "three";
import type { Note } from "./words";

const [WIDTH, HEIGHT] = [480, 640];
const LETTERS = '"Funnel Display", Inter, sans-serif';

/** The number that is counted, on a dark disc so that no face gets in its way. */
const drawCount = (pen: CanvasRenderingContext2D, count: number) => {
  const [x, y, r] = [WIDTH / 2, HEIGHT - 122, 78];
  pen.fillStyle = "rgba(10,8,7,.66)";
  pen.beginPath();
  pen.arc(x, y, r, 0, 2 * Math.PI);
  pen.fill();
  pen.strokeStyle = "rgba(255,255,255,.85)";
  pen.lineWidth = 4;
  pen.beginPath();
  pen.arc(x, y, r - 8, 0, 2 * Math.PI);
  pen.stroke();
  pen.fillStyle = "#fff";
  pen.font = `600 104px ${LETTERS}`;
  pen.textAlign = "center";
  pen.fillText(String(count), x, y + 37);
};

/** A small camera, and why there is nobody in the mirror. */
const drawNote = (pen: CanvasRenderingContext2D, { title, lines, off }: Note) => {
  const [x, y] = [WIDTH / 2, 218];
  pen.strokeStyle = pen.fillStyle = "#fff";
  pen.lineWidth = 6;
  pen.lineCap = pen.lineJoin = "round";
  pen.beginPath();
  pen.roundRect(x - 54, y - 32, 72, 64, 14);
  pen.moveTo(x + 30, y - 8);
  pen.lineTo(x + 54, y - 24);
  pen.lineTo(x + 54, y + 24);
  pen.lineTo(x + 30, y + 8);
  pen.stroke();
  if (off) {
    // The line through it needs some dark on both sides.
    for (const [ink, wide] of [["#000", 20], ["#fff", 6]] as const) {
      pen.strokeStyle = ink;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(x - 50, y + 50);
      pen.lineTo(x + 50, y - 50);
      pen.stroke();
    }
  }
  pen.textAlign = "center";
  pen.font = `600 38px ${LETTERS}`;
  pen.fillText(title, x, y + 118);
  pen.font = `400 25px ${LETTERS}`;
  pen.globalAlpha = 0.78;
  lines.forEach((line, i) => pen.fillText(line, x, y + 164 + i * 35));
  pen.globalAlpha = 1;
};

/** What is written on the glass. */
export const makeMark = () => {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [WIDTH, HEIGHT];
  const picture = new CanvasTexture(sheet);
  let drawn: number | Note = 0;
  return {
    picture,
    draw: (what: number | Note) => {
      const pen = sheet.getContext("2d");
      if (what === drawn || !pen) return;
      drawn = what;
      pen.clearRect(0, 0, WIDTH, HEIGHT);
      pen.textBaseline = "alphabetic";
      if (typeof what === "object") drawNote(pen, what);
      else drawCount(pen, what);
      picture.needsUpdate = true;
    },
  };
};
