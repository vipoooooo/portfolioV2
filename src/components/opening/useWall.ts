import React from "react";
import { SPILL } from "./spill";

/** Free below the card, for the Ask button on a phone, and the least that it hangs in. */
const BELOW = 44;
const LEAST = 250;

/** Two boxes on the page, and the window, in pixels from the top of the page. */
interface Page {
  /** What the wall is placed in. */
  base: { left: number; top: number };
  room: { left: number; top: number; width: number; height: number };
  /** The window. */
  width: number;
  height: number;
}

/**
 * The wall is as wide as the window and begins at its top. Beside the work it is
 * as long as the work, so that the card stays in the window all the way down.
 */
export const wallFor = ({ base, room, width, height }: Page) => {
  const end = room.top + room.height;
  const stays = room.height > height;
  /** This much of the wall is lit, and the light fades out below it. */
  const lit = stays ? height : Math.max(end, height);
  return {
    wall: { left: -base.left, top: -base.top, width, height: (stays ? end : lit) + lit * SPILL },
    frame: { height: lit * (1 + SPILL) },
    place: { left: room.left, top: room.top, width: room.width, height: Math.max((stays ? height - room.top : room.height) - BELOW, LEAST) },
  };
};

const put = (element: HTMLElement, box: object) => {
  for (const [side, long] of Object.entries(box)) element.style.setProperty(side, `${long}px`);
};

/** Keeps the wall, what is seen of it, and the place of the card where the page wants them. */
export const useWall = () => {
  const roomRef = React.useRef<HTMLDivElement | null>(null);
  const wallRef = React.useRef<HTMLDivElement | null>(null);
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const placeRef = React.useRef<HTMLDivElement | null>(null);

  React.useLayoutEffect(() => {
    const [room, wall, frame, place] = [roomRef, wallRef, frameRef, placeRef].map((ref) => ref.current);
    if (!room || !wall || !frame || !place) return;
    const base = wall.offsetParent ?? document.body;
    const onPage = (element: Element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { left, top: top + window.scrollY, width, height };
    };
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      const boxes = wallFor({ base: onPage(base), room: onPage(room), width, height });
      put(wall, boxes.wall);
      put(frame, boxes.frame);
      put(place, boxes.place);
    };
    measure();
    const sizing = new ResizeObserver(measure);
    // The words above it can push it down without changing its size.
    for (const box of [room, base]) sizing.observe(box);
    window.addEventListener("resize", measure);
    return () => {
      sizing.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return { roomRef, wallRef, frameRef, placeRef };
};
