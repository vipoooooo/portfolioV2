/** The cloth and its pole, in pixels. The mouse holds the pole at its lower end. */
export const CLOTH = { wide: 78, high: 50 };
export const POLE = { wide: 2.5, high: 66 };
/** Free space around the cloth, for its waves, and for the shadow. */
export const ROOM = 10;
export const SIZE = { wide: ROOM + POLE.wide + CLOTH.wide + ROOM, high: ROOM + POLE.high };

const TURN = Math.PI * 2;

/**
 * How far the cloth hangs below its straight line, `along` of the way from the
 * pole (0) to the free end (1). The waves run away from the pole and grow on the
 * way, and the wind is never quite the same.
 */
export const sway = (along: number, seconds: number) => {
  const wind = 1 + 0.25 * Math.sin(seconds * 1.3) + 0.15 * Math.sin(seconds * 2.9 + 1);
  const waves = Math.sin(TURN * (1.15 * along - 1.25 * seconds)) + 0.3 * Math.sin(TURN * (2.3 * along - 1.9 * seconds) + 1);
  return 4.6 * wind * along ** 0.75 * waves + 2 * along * along;
};

/** Light on the side of a fold that faces it (above 0), shadow on the other. */
export const shine = (along: number, seconds: number) => {
  const step = 0.01;
  const slope = (sway(along + step, seconds) - sway(Math.max(0, along - step), seconds)) / (2 * step);
  return Math.max(-0.34, Math.min(0.26, -slope / 110));
};

/** Draws the flag one narrow strip after the other, each a little higher or lower. */
export const drawFlag = (pen: CanvasRenderingContext2D, cloth: CanvasImageSource & { width: number; height: number }, dots: number, seconds: number) => {
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
  const left = Math.round((ROOM + POLE.wide / 2) * dots);
  for (let x = 0; x < cloth.width; x++) {
    const along = x / cloth.width;
    const top = (ROOM + sway(along, seconds)) * dots;
    pen.drawImage(cloth, x, 0, 1, cloth.height, left + x, top, 1, cloth.height);
    const light = shine(along, seconds);
    pen.fillStyle = light > 0 ? `rgba(255,255,255,${light})` : `rgba(0,0,0,${-light})`;
    pen.fillRect(left + x, top, 1, cloth.height);
  }

  pen.setTransform(dots, 0, 0, dots, ROOM * dots, ROOM * dots);
  const metal = pen.createLinearGradient(-POLE.wide / 2, 0, POLE.wide / 2, 0);
  metal.addColorStop(0, "#f4efe4");
  metal.addColorStop(1, "#8d867a");
  pen.fillStyle = metal;
  pen.beginPath();
  pen.roundRect(-POLE.wide / 2, -3, POLE.wide, POLE.high + 3, POLE.wide / 2);
  pen.fill();
  pen.fillStyle = "#d9a83c";
  pen.beginPath();
  pen.arc(0, -4, 2.8, 0, TURN);
  pen.fill();
};
