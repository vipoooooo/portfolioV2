import { nameOf, TITLES, type Design, type Setting } from "./design";
import { settles, springAt } from "./spring";

export const GLOW = "#4be37d";

export interface Reading {
  design: Design;
  /** What was touched last; the screen names it. */
  setting: Setting;
  /** Seconds since the button was let go, or null when it rests. */
  since: number | null;
  /** How far the button is pushed in, from 0 to 1. */
  down: number;
}

/** Draws how the button springs back, as on the screen of a measuring tool. */
export const drawDisplay = (
  pen: CanvasRenderingContext2D,
  [width, height]: number[],
  { design, setting, since, down }: Reading
) => {
  const unit = height / 100;
  pen.fillStyle = "#0d0f0e";
  pen.fillRect(0, 0, width, height);
  const [left, right] = [8 * unit, width - 8 * unit];
  const [low, rest] = [88 * unit, 40 * unit];
  const long = Math.min(Math.max(settles(design.bounce), 0.62), 1.3);
  const at = (seconds: number): [number, number] => [
    left + ((right - left) * seconds) / long,
    low + (rest - low) * springAt(design.bounce, seconds),
  ];

  // Faint lines to measure by, and one where the button rests.
  pen.lineWidth = unit * 0.5;
  pen.strokeStyle = "rgba(255,255,255,.07)";
  pen.beginPath();
  for (let i = 0; i <= 10; i++) {
    const x = left + ((right - left) * i) / 10;
    pen.moveTo(x, 12 * unit);
    pen.lineTo(x, 92 * unit);
  }
  pen.stroke();
  pen.strokeStyle = "rgba(255,255,255,.2)";
  pen.setLineDash([unit * 2, unit * 2.4]);
  pen.beginPath();
  pen.moveTo(left, rest);
  pen.lineTo(right, rest);
  pen.stroke();
  pen.setLineDash([]);

  const line = (to: number) => {
    pen.beginPath();
    pen.moveTo(...at(0));
    const steps = 160;
    for (let i = 1; i <= steps; i++) pen.lineTo(...at((to * i) / steps));
    pen.stroke();
  };
  pen.lineJoin = pen.lineCap = "round";
  pen.strokeStyle = GLOW;
  pen.lineWidth = unit * 2.4;
  const moving = since !== null && since < long;
  pen.shadowColor = GLOW;
  pen.shadowBlur = unit * 5;
  // While it springs, the line is drawn along with it.
  pen.globalAlpha = moving || down > 0 ? 0.28 : 1;
  line(long);
  pen.globalAlpha = 1;
  if (moving) line(since);
  if (moving || down > 0) {
    const [x, y] = moving ? at(since) : [left, rest + (low - rest) * down];
    pen.fillStyle = "#eafff0";
    pen.beginPath();
    pen.arc(x, y, unit * 3.4, 0, 2 * Math.PI);
    pen.fill();
  }
  pen.shadowBlur = 0;

  pen.textBaseline = "alphabetic";
  pen.textAlign = "right";
  pen.font = `500 ${unit * 13}px Inter, sans-serif`;
  const value = nameOf(design, setting);
  pen.fillStyle = "#f3f5f2";
  pen.fillText(value, right, 90 * unit);
  pen.fillStyle = "rgba(243,245,242,.6)";
  pen.fillText(TITLES[setting], right - pen.measureText(`${value} `).width - unit, 90 * unit);
};
