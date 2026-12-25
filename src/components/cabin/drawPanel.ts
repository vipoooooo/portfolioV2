import type { LayoutName } from "../booth/parts";
import { cover } from "../booth/camera";
import { FRAMES, PRINTS, type FrameName, type Photo, type Shape, type Sticker } from "./design";
import { drawSticker } from "./draw";
import { areasOf, DOTS, heightOf, keysOf, type Box, type Key, type Panel } from "./panel";
import { KEEP, TAKES } from "./parts";

type Pen = CanvasRenderingContext2D;

const [PAPER, WHITE, INK, SOFT, LINE] = ["#f4f2ee", "#ffffff", "#1b1917", "#77716a", "#dedad3"];
const type = (pen: Pen, size: number, weight = 600) => {
  pen.font = `${weight} ${size}px Inter, sans-serif`;
  pen.letterSpacing = `${-size * 0.02}px`;
};
const round = (pen: Pen, { x, y, width, height }: Box, r: number) => {
  pen.beginPath();
  pen.roundRect(x, y, width, height, Math.min(r, height / 2));
};
const words = (pen: Pen, text: string, x: number, y: number, ink: string, align: CanvasTextAlign = "left") => {
  pen.fillStyle = ink;
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.fillText(text, x, y);
};
const inside = ({ x, y, width, height }: Box, by: number): Box => ({ x: x + by, y: y + by, width: width - 2 * by, height: height - 2 * by });

const drawPhoto = (pen: Pen, photo: Photo, box: Box, r: number) => {
  pen.save();
  round(pen, box, r);
  pen.clip();
  const part = cover([photo.width, photo.height], [box.width, box.height]);
  pen.drawImage(photo, part.x, part.y, part.width, part.height, box.x, box.y, box.width, box.height);
  pen.restore();
};

/** A dark key with a word on it, for what comes next. */
const drawMain = (pen: Pen, { label, box, off }: Key, size = 52) => {
  round(pen, box, 999);
  pen.fillStyle = off ? "#d3cfc7" : INK;
  pen.fill();
  type(pen, size);
  words(pen, label, box.x + box.width / 2, box.y + box.height / 2 + 2, off ? "#8d877f" : WHITE, "center");
};
const drawQuiet = (pen: Pen, box: Box) => {
  round(pen, box, 999);
  pen.fillStyle = WHITE;
  pen.fill();
  pen.lineWidth = 3;
  pen.strokeStyle = LINE;
  pen.stroke();
};

/** The small print that stands for a shape. */
const drawShape = (pen: Pen, shape: Shape, { x, y, width, height }: Box) => {
  const { width: wide, height: high, spots } = PRINTS[shape];
  const one = Math.min((width * 0.84) / 1800, height / 1800);
  pen.save();
  pen.translate(x + width / 2 - (wide * one) / 2, y + height / 2 - (high * one) / 2);
  pen.scale(one, one);
  pen.fillStyle = INK;
  pen.beginPath();
  pen.roundRect(0, 0, wide, high, 50);
  pen.fill();
  pen.fillStyle = WHITE;
  for (const spot of spots) pen.fillRect(spot.x + 14, spot.y + 14, spot.width - 28, spot.height - 28);
  pen.restore();
};

const drawChoice = (pen: Pen, key: Key, panel: Panel) => {
  const { box, label, on } = key;
  const [page, name] = key.id.split(":");
  const card = inside(box, panel.held === key.id ? 6 : 0);
  round(pen, card, 34);
  pen.fillStyle = page === "frame" ? FRAMES[name as FrameName].paper : WHITE;
  pen.fill();
  pen.lineWidth = on ? 10 : 3;
  pen.strokeStyle = on ? INK : page === "frame" && name !== "white" ? "rgb(0 0 0 / 0.08)" : LINE;
  round(pen, inside(card, on ? 5 : 1.5), 30);
  pen.stroke();
  if (page === "frame") {
    if (!on) return;
    // A tick, in the ink of that frame.
    const [x, y] = [card.x + card.width / 2, card.y + card.height / 2];
    pen.strokeStyle = FRAMES[name as FrameName].ink;
    pen.lineWidth = 14;
    pen.lineCap = pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(x - 32, y + 2);
    pen.lineTo(x - 9, y + 25);
    pen.lineTo(x + 34, y - 24);
    pen.stroke();
    return;
  }
  const film = panel.films[name];
  if (page === "film") {
    // The photo fills the key, and its name lies on it.
    if (film) drawPhoto(pen, film, inside(card, on ? 14 : 8), on ? 20 : 26);
    type(pen, 40);
    const wide = pen.measureText(label).width + 48;
    const tag = { x: card.x + card.width / 2 - wide / 2, y: card.y + card.height - 92, width: wide, height: 66 };
    round(pen, tag, 99);
    pen.fillStyle = WHITE;
    pen.fill();
    words(pen, label, card.x + card.width / 2, tag.y + 35, INK, "center");
    return;
  }
  const foot = 70;
  const picture = { x: card.x + 18, y: card.y + 18, width: card.width - 36, height: card.height - 36 - foot };
  if (page === "shape") drawShape(pen, name as Shape, { ...picture, y: picture.y + 6 });
  if (page === "sticker") {
    pen.save();
    pen.translate(picture.x + picture.width / 2, picture.y + picture.height / 2);
    const one = Math.min(picture.width, picture.height) * 0.72;
    pen.scale(one, one);
    if (name === "none") {
      pen.strokeStyle = "#b9b3aa";
      pen.lineWidth = 0.07;
      pen.beginPath();
      pen.arc(0, 0, 0.36, 0, 7);
      pen.moveTo(-0.25, 0.25);
      pen.lineTo(0.25, -0.25);
      pen.stroke();
    } else if (name === "checks") {
      pen.fillStyle = INK;
      for (let i = 0; i < 16; i++) if ((i + Math.floor(i / 4)) % 2) pen.fillRect(-0.4 + (i % 4) * 0.2, -0.4 + Math.floor(i / 4) * 0.2, 0.2, 0.2);
    } else drawSticker(pen, name as Sticker, { hearts: "#ff4f7b", stars: "#ffb92e", smiles: "#ffd93b" }[name as "hearts"]);
    pen.restore();
  }
  type(pen, 38);
  words(pen, label, card.x + card.width / 2, card.y + card.height - foot / 2 - 12, INK, "center");
};

const drawTabs = (pen: Pen, keys: Key[], held: string | null) => {
  for (const { id, label, box, on } of keys) {
    round(pen, box, 999);
    pen.fillStyle = on ? "#e2ded6" : held === id ? "#ebe8e1" : PAPER;
    pen.fill();
    type(pen, 46);
    words(pen, label, box.x + box.width / 2, box.y + box.height / 2 + 2, on ? INK : SOFT, "center");
  }
};

/** Draws the lower screen for this moment. */
export const drawPanel = (pen: Pen, layout: LayoutName, panel: Panel) => {
  const high = heightOf(layout);
  const { title, main } = areasOf(layout);
  const { phase, taken, picks, photos, held } = panel;
  const keys = keysOf(layout, panel).map((key) => (held === key.id && !key.off && !/^(photo|page|shape|frame|film|sticker)/.test(key.id) ? { ...key, box: inside(key.box, 5) } : key));
  const find = (id: string) => keys.find((key) => key.id === id);
  const wide = layout === "wide";
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, DOTS, high);
  const head = (lines: string[], small: string) => {
    type(pen, wide ? 62 : 66, 700);
    if (wide) {
      lines.forEach((line, i) => words(pen, line, title.x, title.y + 38 + i * 70, INK));
      type(pen, 40, 500);
      words(pen, small, title.x, title.y + 56 + lines.length * 70, SOFT);
      return;
    }
    words(pen, lines.join(" "), title.x, title.y + title.height / 2, INK);
    type(pen, 46, 500);
    words(pen, small, title.x + title.width, title.y + title.height / 2 + 4, SOFT, "right");
  };

  if (phase === "idle") {
    const start = find("start")!;
    drawMain(pen, start, 112);
    type(pen, 60, 500);
    words(pen, "Six photos. Keep your four best.", DOTS / 2, start.box.y + start.box.height + 88, SOFT, "center");
    return;
  }
  if (phase === "asking" || phase === "printing" || phase === "done") {
    const [big, small] = {
      asking: ["Say yes to the camera", "Your photos stay on your device."],
      printing: ["Printing", "The camera is already off."],
      done: ["There you are", "Your print is in the tray."],
    }[phase];
    type(pen, 92, 700);
    words(pen, big, DOTS / 2, high * 0.4, INK, "center");
    type(pen, 52, 500);
    words(pen, small, DOTS / 2, high * 0.4 + 96, SOFT, "center");
    if (phase === "printing") {
      const bar = { x: 300, y: high * 0.4 + 170, width: DOTS - 600, height: 20 };
      round(pen, bar, 10);
      pen.fillStyle = LINE;
      pen.fill();
      round(pen, { ...bar, width: Math.max(bar.width * panel.printed, 20) }, 10);
      pen.fillStyle = INK;
      pen.fill();
    }
  }
  if (phase === "posing") {
    head(wide ? ["Look into", "the camera"] : ["Look into the camera"], `${taken} of ${TAKES}`);
    const slots = keysOf(layout, { ...panel, phase: "picking" }).filter(({ id }) => id.startsWith("photo"));
    slots.forEach(({ box }, i) => {
      if (photos[i]) return drawPhoto(pen, photos[i], box, 26);
      round(pen, box, 26);
      pen.fillStyle = "#e8e5df";
      pen.fill();
      type(pen, 60);
      words(pen, String(i + 1), box.x + box.width / 2, box.y + box.height / 2, "#b5afa6", "center");
    });
  }
  if (phase === "picking") {
    head(wide ? ["Pick your", "four best"] : ["Pick your four best"], `${picks.length} of ${KEEP}`);
    for (const { id, box, on } of keys) {
      const i = Number(id.split(":")[1]);
      if (!id.startsWith("photo") || !photos[i]) continue;
      const card = inside(box, held === id ? 6 : 0);
      pen.globalAlpha = on || picks.length < KEEP ? 1 : 0.45;
      drawPhoto(pen, photos[i], card, 26);
      pen.globalAlpha = 1;
      if (!on) continue;
      pen.lineWidth = 11;
      pen.strokeStyle = INK;
      round(pen, inside(card, 5), 22);
      pen.stroke();
      pen.beginPath();
      pen.arc(card.x + card.width - 48, card.y + 48, 33, 0, 7);
      pen.fillStyle = INK;
      pen.fill();
      type(pen, 42, 700);
      words(pen, String(picks.indexOf(i) + 1), card.x + card.width - 48, card.y + 50, WHITE, "center");
    }
    drawMain(pen, find("next")!);
  }
  if (phase === "styling") {
    drawTabs(pen, keys.filter(({ id }) => id.startsWith("page")), held);
    if (wide) {
      pen.fillStyle = LINE;
      pen.fillRect(main.x - 21, main.y, 3, main.height);
    }
    for (const key of keys) if (/^(shape|frame|film|sticker):/.test(key.id)) drawChoice(pen, key, panel);
    const back = find("back")!.box;
    drawQuiet(pen, back);
    pen.strokeStyle = INK;
    pen.lineWidth = 9;
    pen.lineCap = pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(back.x + back.width / 2 + 11, back.y + back.height / 2 - 24);
    pen.lineTo(back.x + back.width / 2 - 13, back.y + back.height / 2);
    pen.lineTo(back.x + back.width / 2 + 11, back.y + back.height / 2 + 24);
    pen.stroke();
    drawMain(pen, find("print")!);
  }
  const stop = find("stop");
  if (stop) {
    drawQuiet(pen, stop.box);
    type(pen, 52);
    words(pen, stop.label, stop.box.x + stop.box.width / 2, stop.box.y + stop.box.height / 2 + 2, INK, "center");
  }
};
