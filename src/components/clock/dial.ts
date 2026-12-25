import { font } from "../../theme/tokens";

/**
 * What is printed on the dial. All measures are in dots of the drawing that it
 * was measured from, away from the middle: right and down are more.
 */
export const DIAL = { width: 898, height: 378 };
const [LEFT, TOP] = [-DIAL.width / 2, -DIAL.height / 2];
const BLACK = "#0b0b0b";
const RED = "#a81f16";

/** Bars: left, top, right, bottom. */
type Bar = [number, number, number, number];
const NINE: Bar[] = [
  [0, 0, 73, 4.6], [0, 0, 20, 16.6], [0, 12.8, 44, 16.6], [53, 0, 73, 29.6], [0, 25, 73, 29.6],
];
const SIX = NINE.map(([a, b, c, d]): Bar => [73 - c, 29.6 - d, 73 - a, 29.6 - b]);
const THREE: Bar[] = [
  [0, 0, 74, 4.6], [0, 25, 74, 29.6], [21, 12.9, 74, 16.7], [53, 0, 74, 29.6],
];
const TWELVE: Bar[] = [
  // The one and its foot, which runs on under the two.
  [0, 0, 26, 5], [6, 0, 26, 29.6], [6, 25.6, 82, 29.6],
  [32.5, 0, 82, 5], [62, 0, 82, 21.6], [39, 18, 82, 21.6],
];

const bars = (pen: CanvasRenderingContext2D, x: number, y: number, shape: Bar[]) => {
  pen.beginPath();
  for (const [a, b, c, d] of shape) pen.roundRect(x + a, y + b, c - a, d - b, 0.8);
  pen.fill();
};

const line = (pen: CanvasRenderingContext2D, from: [number, number], to: [number, number]) => {
  pen.beginPath();
  pen.moveTo(...from);
  pen.lineTo(...to);
  pen.stroke();
};

/** Wide letters: the site's own, stretched, as on old instruments. */
const words = (
  pen: CanvasRenderingContext2D,
  text: string,
  y: number,
  { size, weight, wide, apart, ink }: { size: number; weight: number; wide: number; apart: number; ink: string }
) => {
  pen.save();
  pen.translate(0, y);
  pen.scale(wide, 1);
  pen.font = `${weight} ${size}px ${font.text}`;
  pen.letterSpacing = `${apart}px`;
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  pen.fillStyle = ink;
  // The space after the last letter would push it to the left.
  pen.fillText(text, apart / 2, 0);
  pen.restore();
};

export const printDial = (pen: CanvasRenderingContext2D, scale: number) => {
  pen.setTransform(scale, 0, 0, scale, -LEFT * scale, -TOP * scale);
  pen.fillStyle = "#fffaf0";
  pen.fillRect(LEFT, TOP, DIAL.width, DIAL.height);

  // A line for every hour, from near the middle out over the edge. The four
  // with a number are shorter.
  pen.strokeStyle = BLACK;
  pen.lineWidth = 1.7;
  for (let hour = 1; hour < 12; hour++) {
    if (hour % 3 === 0) continue;
    const turn = (hour / 12) * 2 * Math.PI;
    const [x, y] = [Math.sin(turn), -Math.cos(turn)];
    line(pen, [x * 115.5, y * 115.5], [x * 600, y * 600]);
  }
  line(pen, [0, TOP], [0, -160]);
  line(pen, [0, 160], [0, 171]);
  for (const side of [-1, 1]) {
    line(pen, [side * 401, 0], [side * 460, 0]);
    line(pen, [side * 167, 0], [side * 297, 0]);
    pen.strokeStyle = RED;
    line(pen, [side * 115, 0], [side * 167, 0]);
    pen.strokeStyle = BLACK;
  }

  pen.fillStyle = BLACK;
  bars(pen, -44, -144.6, TWELVE);
  // The two swings around into its foot.
  pen.beginPath();
  pen.moveTo(32 - 44, 26.5 - 144.6);
  pen.quadraticCurveTo(32 - 44, 18 - 144.6, 40 - 44, 18 - 144.6);
  pen.lineTo(46 - 44, 21.6 - 144.6);
  pen.quadraticCurveTo(39.4 - 44, 21.6 - 144.6, 39.4 - 44, 26.5 - 144.6);
  pen.fill();
  bars(pen, 312, -14.8, THREE);
  bars(pen, -36.5, 114.6, SIX);
  bars(pen, -385, -14.8, NINE);

  words(pen, "VIPHOU", 73.5, { size: 14.6, weight: 600, wide: 1.34, apart: 1.5, ink: BLACK });
  words(pen, "DESIGNED BY VIPHOU", 182.6, { size: 8.4, weight: 600, wide: 1.06, apart: 0.35, ink: RED });
};
