import type { LayoutName } from "../booth/parts";
import { FILMS, FRAMES, SHAPES, STICKERS, type Design, type Photo } from "./design";
import { KEEP, SIZES, TAKES } from "./parts";
import type { Phase } from "./run";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** What can be touched on the lower screen. */
export interface Key {
  id: string;
  /** What it is called, for those who do not see it. */
  label: string;
  box: Box;
  /** For something that is on or off. */
  on?: boolean;
  off?: boolean;
}

/** The four things that can be chosen, one page for each. */
export const PAGES = { shape: "Shape", frame: "Frame", film: "Film", sticker: "Stickers" } as const;
export type Page = keyof typeof PAGES;
const CHOICES: Record<Page, [name: string, label: string][]> = {
  shape: Object.entries(SHAPES),
  frame: Object.keys(FRAMES).map((name) => [name, name[0].toUpperCase() + name.slice(1)]),
  film: Object.entries(FILMS),
  sticker: Object.entries(STICKERS),
};

/** All that the lower screen shows. */
export interface Panel {
  phase: Phase;
  taken: number;
  picks: number[];
  printed: number;
  page: Page;
  design: Design;
  /** The photos as they were taken, and one of them in every film. */
  photos: Photo[];
  films: Partial<Record<string, Photo>>;
  /** What a finger is on. */
  held: string | null;
}

export const DOTS = 1400;
export const heightOf = (layout: LayoutName) => Math.round((DOTS * SIZES[layout].touch[4]) / SIZES[layout].touch[3]);
const EDGE = 44;
const GAP = 18;
/** On phones the screen is small, and a finger is not. */
const ROWS: Record<LayoutName, number> = { wide: 124, tall: 172 };
/** On large screens the words and the main keys stand in a column on the left. */
const COLUMN = 372;

/** Cuts a part of the screen into rows and columns. */
const cut = (area: Box, columns: number, rows: number, gap = GAP): Box[] => {
  const [width, height] = [(area.width - (columns - 1) * gap) / columns, (area.height - (rows - 1) * gap) / rows];
  return Array.from({ length: columns * rows }, (_, i) => ({
    x: area.x + (i % columns) * (width + gap), y: area.y + Math.floor(i / columns) * (height + gap), width, height,
  }));
};

export const areasOf = (layout: LayoutName) => {
  const ROW = ROWS[layout];
  const high = heightOf(layout);
  const [inner, deep] = [DOTS - 2 * EDGE, high - 2 * EDGE];
  const foot = { x: EDGE, y: high - EDGE - ROW, width: inner, height: ROW };
  if (layout === "wide") {
    const right = EDGE + COLUMN + 40;
    return {
      title: { x: EDGE, y: EDGE, width: COLUMN, height: 200 },
      main: { x: right, y: EDGE, width: DOTS - EDGE - right, height: deep },
      tabs: { x: EDGE, y: EDGE, width: COLUMN, height: deep - ROW - GAP },
      foot: { ...foot, width: COLUMN },
    };
  }
  return {
    title: { x: EDGE, y: EDGE, width: inner, height: 92 },
    main: { x: EDGE, y: EDGE + ROW + GAP, width: inner, height: deep - 2 * (ROW + GAP) },
    tabs: { x: EDGE, y: EDGE, width: inner, height: ROW },
    foot,
  };
};

/** Everything that can be touched now, and where it is. */
export const keysOf = (layout: LayoutName, { phase, taken, picks, page, design }: Panel): Key[] => {
  const { main, tabs, foot, title } = areasOf(layout);
  const [high, ROW] = [heightOf(layout), ROWS[layout]];
  if (phase === "idle") {
    const height = Math.min(high * 0.42, 260);
    return [{ id: "start", label: "Touch to start", box: { x: 170, y: high * 0.46 - height / 2, width: DOTS - 340, height } }];
  }
  if (phase === "asking" || phase === "posing") return [{ id: "stop", label: "Stop", box: foot }];
  if (phase === "picking") {
    const area = layout === "wide" ? main : { ...main, y: title.y + title.height + GAP, height: foot.y - title.y - title.height - 2 * GAP };
    return [
      ...cut(area, 3, TAKES / 3).map((box, i): Key => {
        const at = picks.indexOf(i);
        return { id: `photo:${i}`, label: `Photo ${i + 1}${at < 0 ? "" : `, number ${at + 1} on the print`}`, box, on: at >= 0, off: i >= taken || (at < 0 && picks.length === KEEP) };
      }),
      { id: "next", label: "Next", box: foot, off: picks.length < KEEP },
    ];
  }
  if (phase !== "styling") return [];
  const names = Object.keys(PAGES) as Page[];
  const choices = CHOICES[page];
  const columns = { shape: 3, frame: 4, film: 2, sticker: 3 }[page];
  const back = { ...foot, width: ROW };
  return [
    ...cut(tabs, layout === "wide" ? 1 : 4, layout === "wide" ? 4 : 1, 14).map((box, i): Key => ({
      id: `page:${names[i]}`, label: PAGES[names[i]], box, on: names[i] === page,
    })),
    ...cut(main, columns, Math.ceil(choices.length / columns)).slice(0, choices.length).map((box, i): Key => ({
      id: `${page}:${choices[i][0]}`, label: choices[i][1], box, on: design[page] === choices[i][0],
    })),
    { id: "back", label: "Back to the photos", box: back },
    { id: "print", label: "Print", box: { ...foot, x: foot.x + ROW + GAP, width: foot.width - ROW - GAP } },
  ];
};
