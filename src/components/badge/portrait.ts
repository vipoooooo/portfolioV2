type Pen = CanvasRenderingContext2D;
type Size = [width: number, height: number];

/** Where a head belongs in the place for the photo, as parts of its size. */
export const HEAD = { x: 0.5, top: 0.03, chin: 0.67 };

/** Where the head is in the picture of Viphou, as parts of its height. */
const PHOTO = { top: 0.062, middle: 0.492 };
/** How much wider than its place the picture is, so that the shoulders fill it. */
const WIDER = 1.06;
/** Free above the hair, as a part of the height. */
const ABOVE = 0.045;

/** Viphou, before the plain sheet of a photographer. The shirt is as white as the card. */
export const drawHost = (pen: Pen, [width, height]: Size, photo: CanvasImageSource) => {
  const sheet = pen.createRadialGradient(width / 2, height * 0.36, 0, width / 2, height * 0.36, width * 0.72);
  sheet.addColorStop(0, "#d9dccb");
  sheet.addColorStop(1, "#b3b99b");
  pen.fillStyle = sheet;
  pen.fillRect(0, 0, width, height);
  const wide = width * WIDER;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(photo, width / 2 - wide * PHOTO.middle, height * ABOVE - wide * PHOTO.top, wide, wide);
};

/** Nobody yet: the outline that a photo is taken in. */
export const drawNobody = (pen: Pen, [width, height]: Size, ink: string) => {
  const [middle, chin] = [width * HEAD.x, height * HEAD.chin];
  const tall = height * (HEAD.chin - HEAD.top);
  pen.fillStyle = ink;
  pen.beginPath();
  pen.ellipse(middle, height * HEAD.top + tall * 0.52, tall * 0.36, tall * 0.48, 0, 0, 2 * Math.PI);
  pen.fill();
  const half = height * 0.56;
  pen.beginPath();
  pen.moveTo(middle - half, height + 1);
  pen.bezierCurveTo(middle - half, chin + height * 0.12, middle - half * 0.6, chin + height * 0.06, middle, chin + height * 0.06);
  pen.bezierCurveTo(middle + half * 0.6, chin + height * 0.06, middle + half, chin + height * 0.12, middle + half, height + 1);
  pen.fill();
};

let guide: HTMLCanvasElement | null = null;
/** A veil over all but the shape that a head and shoulders should fill. */
export const drawGuide = (pen: Pen, [width, height]: Size) => {
  if (!guide) {
    guide = document.createElement("canvas");
    [guide.width, guide.height] = [Math.round(width * 2), Math.round(height * 2)];
    const veil = guide.getContext("2d");
    if (veil) {
      veil.scale(2, 2);
      veil.fillStyle = "rgb(251 252 251 / 0.62)";
      veil.fillRect(0, 0, width, height);
      veil.globalCompositeOperation = "destination-out";
      drawNobody(veil, [width, height], "#000000");
    }
  }
  pen.drawImage(guide, 0, 0, width, height);
};
