import { coverRect, parseInset, type Flight, type Rect } from "./geometry";

/** A sticker or label that travels with the picture while it fades. */
interface LooseItem {
  copy: HTMLElement;
  rect: Rect;
}

/** What was on screen just before the page changed. */
export interface FlightStart {
  kind: "open" | "close" | "next";
  /** The visible part of the box, even halfway through a move. */
  box: Rect;
  /** The whole picture, cropped parts included. */
  picture: Rect | null;
  /** How bright the lamp behind the picture is. */
  glow: string;
  /** How much light the picture gets at night, which hovering changes too. */
  light: string;
  loose: LooseItem[];
}

export const isSeen = (rect: Rect) =>
  rect.y + rect.height > 0 && rect.y < window.innerHeight;

/** The element a flight starts from on the old page. */
export const startSelector = (flight: NonNullable<Flight>) =>
  flight.kind === "next"
    ? `[data-flight-next="${flight.id}"]`
    : `[data-flight-box="${flight.id}"]`;

export const wholePicture = (media: HTMLElement): Rect => {
  const rect = media.getBoundingClientRect();
  if (!(media instanceof HTMLImageElement)) return rect;
  // Mid-flight the picture is already laid out whole.
  if (media.style.objectFit === "fill" || !media.naturalWidth) return rect;
  const [x = 50, y = 50] = getComputedStyle(media)
    .objectPosition.split(" ")
    .map(parseFloat);
  return coverRect(
    rect,
    { width: media.naturalWidth, height: media.naturalHeight },
    [x / 100, y / 100]
  );
};

/** How bright the lamp behind the picture is: `--glow` is 1 at night. */
const GLOW = "0";

export const glowOf = (box: HTMLElement) =>
  getComputedStyle(box).getPropertyValue("--glow").trim() || GLOW;

const visibleBox = (box: HTMLElement): Rect => {
  const { x, y, width, height } = box.getBoundingClientRect();
  const inset = parseInset(getComputedStyle(box).clipPath);
  if (!inset) return { x, y, width, height };
  const [top, right, bottom, left] = inset;
  return {
    x: x + left,
    y: y + top,
    width: width - left - right,
    height: height - top - bottom,
  };
};

/** Measures the old page. Null when there is nothing on screen to carry over. */
export const measureStart = (
  main: HTMLElement,
  flight: Flight
): FlightStart | null => {
  const source =
    flight && main.querySelector<HTMLElement>(startSelector(flight));
  if (!flight || !source) return null;
  const box = visibleBox(source);
  if (!isSeen(box)) return null;

  const isNext = flight.kind === "next";
  const media = source.querySelector<HTMLElement>("[data-media]");
  const items = isNext ? [source] : [];
  return {
    kind: flight.kind,
    box,
    picture: media && !isNext ? wholePicture(media) : null,
    glow: glowOf(source),
    light: media ? getComputedStyle(media).filter : "",
    loose: items
      .map((item) => ({
        copy: item.cloneNode(true) as HTMLElement,
        rect: item.getBoundingClientRect(),
        opacity: Number(getComputedStyle(item).opacity || 1),
      }))
      .filter(({ opacity, rect }) => opacity > 0 && rect.width > 1),
  };
};
