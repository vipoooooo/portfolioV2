type Pen = CanvasRenderingContext2D;

/** Where a pen was, on the card, and how thick its line is there. */
export type Dot = [x: number, y: number, wide: number];
/** From where the pen comes down to where it is lifted. */
export type Stroke = Dot[];

/** A thin pen: a slow line is thick, a quick one thin. */
const [THIN, THICK] = [1.1, 2.7];
/** Dots nearer than this only make the line shake. */
const NEAR = 2;
/** More than anyone needs for a name. */
export const MOST = 1500;

/** The stroke with one more dot, or the same one if the pen has hardly moved. */
export const draw = (stroke: Stroke, x: number, y: number, seconds: number): Stroke => {
  const last = stroke[stroke.length - 1];
  if (!last) return [[x, y, (THIN + THICK) / 2]];
  const far = Math.hypot(x - last[0], y - last[1]);
  if (far < NEAR) return stroke;
  const speed = far / Math.max(seconds, 0.004);
  const wanted = THIN + (THICK - THIN) * Math.exp(-speed / 420);
  return [...stroke, [x, y, last[2] + (wanted - last[2]) * 0.3]];
};

export const countDots = (strokes: Stroke[]) => strokes.reduce((sum, stroke) => sum + stroke.length, 0);

/** Curves from the middle of each piece to the middle of the next one. */
export const drawInk = (pen: Pen, strokes: Stroke[], ink: string) => {
  pen.save();
  pen.strokeStyle = pen.fillStyle = ink;
  pen.lineCap = pen.lineJoin = "round";
  for (const stroke of strokes) {
    if (stroke.length === 1) {
      const [[x, y, wide]] = stroke;
      pen.beginPath();
      pen.arc(x, y, wide * 0.8, 0, 2 * Math.PI);
      pen.fill();
      continue;
    }
    let [fromX, fromY] = stroke[0];
    for (let i = 1; i < stroke.length; i++) {
      const [x, y, wide] = stroke[i - 1];
      const [nextX, nextY, nextWide] = stroke[i];
      const last = i === stroke.length - 1;
      const [toX, toY] = last ? [nextX, nextY] : [(x + nextX) / 2, (y + nextY) / 2];
      pen.lineWidth = (wide + nextWide) / 2;
      pen.beginPath();
      pen.moveTo(fromX, fromY);
      pen.quadraticCurveTo(x, y, toX, toY);
      pen.stroke();
      [fromX, fromY] = [toX, toY];
    }
  }
  pen.restore();
};
