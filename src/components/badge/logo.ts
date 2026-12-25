type Pen = CanvasRenderingContext2D;

/** Height of the letters, and how thick their lines are. */
const TALL = 46;
const [BEAM, POST] = [9.5, 11];
const GAP = 7.5;

/** A letter is a filled shape. What lies inside another shape is cut out. */
type Letter = [wide: number, draw: (pen: Pen, wide: number) => void];

const V: Letter = [72, (pen, wide) => {
  pen.moveTo(0, 0);
  pen.lineTo(13, 0);
  pen.lineTo(wide / 2, TALL - 13.5);
  pen.lineTo(wide - 13, 0);
  pen.lineTo(wide, 0);
  pen.lineTo(wide / 2 + 7.4, TALL);
  pen.lineTo(wide / 2 - 7.4, TALL);
  pen.closePath();
}];
const I: Letter = [POST, (pen) => pen.rect(0, 0, POST, TALL)];
const P: Letter = [59, (pen, wide) => {
  // Its bowl has square shoulders, rounded a little.
  pen.moveTo(0, 0);
  pen.lineTo(wide - 9, 0);
  pen.quadraticCurveTo(wide, 0, wide, 9);
  pen.lineTo(wide, 22);
  pen.quadraticCurveTo(wide, 31, wide - 9, 31);
  pen.lineTo(POST, 31);
  pen.lineTo(POST, TALL);
  pen.lineTo(0, TALL);
  pen.closePath();
  pen.roundRect(POST, BEAM, wide - 2 * POST, 31 - 2 * BEAM, [0, 2.5, 2.5, 0]);
}];
const H: Letter = [60, (pen, wide) => {
  const middle = (TALL - BEAM) / 2;
  pen.moveTo(0, 0);
  pen.lineTo(POST, 0);
  pen.lineTo(POST, middle);
  pen.lineTo(wide - POST, middle);
  pen.lineTo(wide - POST, 0);
  pen.lineTo(wide, 0);
  pen.lineTo(wide, TALL);
  pen.lineTo(wide - POST, TALL);
  pen.lineTo(wide - POST, middle + BEAM);
  pen.lineTo(POST, middle + BEAM);
  pen.lineTo(POST, TALL);
  pen.lineTo(0, TALL);
  pen.closePath();
}];
/** A filled block with someone in it: a head and shoulders, as on every pass. */
const O: Letter = [59, (pen, wide) => {
  const middle = wide / 2;
  pen.roundRect(0, 0, wide, TALL, 9);
  pen.moveTo(middle + 7.2, 15.6);
  pen.arc(middle, 15.6, 7.2, 0, 2 * Math.PI);
  pen.moveTo(middle - 14, 38.5);
  pen.bezierCurveTo(middle - 14, 29, middle - 8, 25.6, middle, 25.6);
  pen.bezierCurveTo(middle + 8, 25.6, middle + 14, 29, middle + 14, 38.5);
  pen.closePath();
}];
const U: Letter = [59, (pen, wide) => {
  pen.moveTo(0, 0);
  pen.lineTo(POST, 0);
  pen.lineTo(POST, TALL - BEAM - 4);
  pen.quadraticCurveTo(POST, TALL - BEAM, POST + 4, TALL - BEAM);
  pen.lineTo(wide - POST - 4, TALL - BEAM);
  pen.quadraticCurveTo(wide - POST, TALL - BEAM, wide - POST, TALL - BEAM - 4);
  pen.lineTo(wide - POST, 0);
  pen.lineTo(wide, 0);
  pen.lineTo(wide, TALL - 10);
  pen.quadraticCurveTo(wide, TALL, wide - 10, TALL);
  pen.lineTo(10, TALL);
  pen.quadraticCurveTo(0, TALL, 0, TALL - 10);
  pen.closePath();
}];

/** V and I may stand closer, since the V leans away. */
const WORD: [Letter, space: number][] = [[V, 3], [I, GAP], [P, GAP], [H, GAP], [O, GAP], [U, 0]];
export const LOGO = {
  width: WORD.reduce((sum, [[wide], space]) => sum + wide + space, 0),
  height: TALL,
};

/** VIPHOU in wide, square letters. Drawn here, since no typeface has them. */
export const drawLogo = (pen: Pen, x: number, y: number, ink: string) => {
  pen.save();
  pen.translate(x, y);
  pen.fillStyle = ink;
  for (const [[wide, draw], space] of WORD) {
    pen.beginPath();
    draw(pen, wide);
    pen.fill("evenodd");
    pen.translate(wide + space, 0);
  }
  pen.restore();
};
