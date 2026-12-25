import { getProject, type ProjectId } from "../../data/portfolio.data";
import { isHome } from "../site/parts";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Sides = [top: number, right: number, bottom: number, left: number];

/** Where a whole `object-fit: cover` picture sits, cropped parts included. */
export const coverRect = (
  box: Rect,
  natural: { width: number; height: number },
  position: [number, number]
): Rect => {
  const scale = Math.max(
    box.width / natural.width,
    box.height / natural.height
  );
  const width = natural.width * scale;
  const height = natural.height * scale;
  return {
    x: box.x + (box.width - width) * position[0],
    y: box.y + (box.height - height) * position[1],
    width,
    height,
  };
};

/** How far each side of `from` sits inside the same side of `to`. */
export const insetBetween = (from: Rect, to: Rect): Sides => [
  from.y - to.y,
  to.x + to.width - (from.x + from.width),
  to.y + to.height - (from.y + from.height),
  from.x - to.x,
];

/** Reads the sides of a computed `inset(...)`. */
export const parseInset = (clipPath: string): Sides | null => {
  const match = clipPath.match(/^inset\(([^)]*?)(?: round.*)?\)$/);
  if (!match) return null;
  const [top, right = top, bottom = top, left = right] = match[1]
    .split(" ")
    .map(parseFloat);
  return [top, right, bottom, left];
};

/** What moves between two pages, if anything does. */
export type Flight = { kind: "open" | "close" | "next"; id: ProjectId } | null;

const projectAt = (path: string) =>
  getProject(path.match(/^\/project\/([^/]+)\/?$/)?.[1])?.id;

export const pickFlight = (fromPath: string, toPath: string): Flight => {
  const from = projectAt(fromPath);
  const to = projectAt(toPath);
  if (isHome(fromPath) && to) return { kind: "open", id: to };
  if (isHome(toPath) && from) return { kind: "close", id: from };
  if (from && to) return { kind: "next", id: to };
  return null;
};

/**
 * Work and "back" return to where they were. Anything else has no such place,
 * and starts at its own top.
 */
export const scrollTarget = (
  action: "POP" | "PUSH" | "REPLACE",
  path: string,
  saved: number | undefined
) => (action === "POP" || path === "/" ? saved : undefined);
