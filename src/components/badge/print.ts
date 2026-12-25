import { drawInk, type Stroke } from "./ink";
import { drawLogo, LOGO } from "./logo";
import { CARD, HOST_PHOTO, PLACES } from "./sizes";

type Pen = CanvasRenderingContext2D;

/** The two colours that the card is printed in: its logo, and its small words. */
export const INKS = {
  olive: { logo: "#555a35", label: "#a9b06a" },
  blue: { logo: "#29447a", label: "#7f9ed0" },
  red: { logo: "#93301f", label: "#d99079" },
  black: { logo: "#262626", label: "#a3a09a" },
} as const;
export type Ink = keyof typeof INKS;

export interface Card {
  /** Viphou's own card, or that of someone who visits. */
  host: boolean;
  name: string;
  /** The second line: where Viphou works, or the number of a visitor. */
  line: string;
  /** What Viphou does there. */
  role?: string;
  ink: Ink;
  strokes: Stroke[];
}
/** What is only there while someone works on the card. */
export interface Hints {
  /** The part that is being changed. */
  field: "name" | "sign" | "photo" | null;
  /** Whether the line in the text is there now; it blinks. */
  caret: boolean;
}

/** The narrow letters of the name. Loaded with the card. */
export const NARROW = '"Archivo Narrow", "Arial Narrow", Inter, sans-serif';
const LABEL = "Inter, system-ui, sans-serif";
const VALUE = "#4c4c4a";
const FAINT = "#c3c2bb";
export const LONGEST = 22;
const [LEFT, RIGHT] = [15, CARD.width - 19];
/** The letters of Viphou's own name, and of the line below it. */
const [LARGE, MIDDLE] = [44, 32];

/** The logo on the back is this much of the one on the front. */
const MARK = 0.58;

/** The largest size at which it fits, so that a long name is never cut. */
export const fit = (pen: Pen, text: string, size: number, wide: number) => {
  pen.font = `500 ${size}px ${NARROW}`;
  return Math.min(size, (size * wide) / Math.max(pen.measureText(text).width, 1));
};

const label = (pen: Pen, text: string, x: number, y: number, ink: string, align: CanvasTextAlign = "left", size = 22) => {
  pen.font = `600 ${size}px ${LABEL}`;
  pen.letterSpacing = "-0.2px";
  pen.textAlign = align;
  pen.fillStyle = ink;
  pen.fillText(text, x, y);
};
const value = (pen: Pen, text: string, x: number, y: number, size = 32, align: CanvasTextAlign = "left") => {
  pen.font = `500 ${size}px ${NARROW}`;
  pen.letterSpacing = "0.2px";
  pen.textAlign = align;
  pen.fillText(text, x, y);
};

/**
 * The front, in dots of the card. `portrait` draws whoever is on it into the
 * place for the photo; the pen is already there, and cannot leave it.
 */
export const printFront = (
  pen: Pen,
  card: Card,
  portrait: (pen: Pen, size: [width: number, height: number]) => void,
  { field, caret }: Hints = { field: null, caret: false }
) => {
  const ink = INKS[card.ink];
  pen.fillStyle = "#fbfcfb";
  pen.fillRect(0, 0, CARD.width, CARD.height);
  pen.textBaseline = "alphabetic";

  const { name, sign } = PLACES;
  const photo = card.host ? HOST_PHOTO : PLACES.photo;
  pen.save();
  pen.beginPath();
  pen.roundRect(photo.x, photo.y, photo.width, photo.height, [0, 0, 18, 18]);
  pen.clip();
  pen.translate(photo.x, photo.y);
  portrait(pen, [photo.width, photo.height]);
  pen.restore();

  drawLogo(pen, (CARD.width - LOGO.width) / 2, 82, ink.logo);

  label(pen, "hello, my name is", LEFT, 179, ink.label);
  if (card.host) {
    // Only who they are and what they do, large enough to read from afar.
    const wide = RIGHT - LEFT;
    pen.fillStyle = VALUE;
    const called = card.name.toLocaleUpperCase();
    value(pen, called, LEFT, 222, fit(pen, called, LARGE, wide));
    label(pen, "I work at", LEFT, 269, ink.label);
    pen.fillStyle = VALUE;
    value(pen, card.line.toLocaleUpperCase(), LEFT, 306, MIDDLE);
    if (!card.role) return;
    label(pen, "role", RIGHT, 269, ink.label, "right");
    pen.fillStyle = VALUE;
    value(pen, card.role.toLocaleUpperCase(), RIGHT, 306, MIDDLE, "right");
    return;
  }
  const access = "VISITOR";
  pen.fillStyle = VALUE;
  value(pen, access, RIGHT, 219, 32, "right");
  const room = RIGHT - LEFT - pen.measureText(access).width - 24;
  const text = (card.name || "your name").toLocaleUpperCase();
  const size = fit(pen, text, 32, room);
  pen.fillStyle = card.name ? VALUE : FAINT;
  value(pen, text, LEFT, 219, size);
  if (field === "name") {
    pen.fillStyle = ink.label;
    pen.fillRect(LEFT, name.y + name.height - 3, room, 2);
    const end = card.name ? LEFT + pen.measureText(text).width + 3 : LEFT - 3;
    pen.fillStyle = ink.logo;
    if (caret) pen.fillRect(end, 193, 2.4, 29);
  }

  label(pen, "visitor code", LEFT, 269, ink.label);
  pen.fillStyle = VALUE;
  value(pen, card.line, LEFT, 306);

  label(pen, "signature", RIGHT, 331, ink.label, "right");
  if (field === "sign" || !card.strokes.length) {
    pen.fillStyle = field === "sign" ? ink.label : FAINT;
    pen.fillRect(LEFT, sign.y + 66, RIGHT - LEFT, field === "sign" ? 2 : 1.2);
  }
  drawInk(pen, card.strokes, "#33332f");
};

/**
 * The back: whose card this is, once more, and where it belongs. With a
 * `question` there is room below it for the answers, on a small card down to
 * its foot.
 */
export const printBack = (pen: Pen, card: Card, question?: string, small = false) => {
  const ink = INKS[card.ink];
  pen.fillStyle = ink.logo;
  pen.fillRect(0, 0, CARD.width, CARD.height);
  pen.save();
  pen.translate(CARD.width / 2, question ? 128 : CARD.height / 2);
  pen.scale(MARK, MARK);
  drawLogo(pen, -LOGO.width / 2, -LOGO.height / 2, "#fbfcfb");
  pen.restore();
  pen.textBaseline = "alphabetic";
  if (question) {
    pen.fillStyle = "#fbfcfb";
    value(pen, question.toLocaleUpperCase(), CARD.width / 2, 234, fit(pen, question.toLocaleUpperCase(), 42, 390), "center");
  }
  if (small) return;
  label(pen, "found it? bring it to", CARD.width / 2, 633, ink.label, "center", 17);
  pen.fillStyle = "#fbfcfb";
  value(pen, "PHNOM PENH, CAMBODIA", CARD.width / 2, 658, 22, "center");
};
