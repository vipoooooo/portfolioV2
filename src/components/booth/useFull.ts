import React from "react";
import type { Spare } from "./gaze";

/** So long the card takes to fill the window, in seconds. */
const LONG = 0.5;
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const NONE: Spare = { above: 0, below: 0, aside: 0 };

interface Parts {
  /** Keeps the place of the card on the page while it is away. */
  slotRef: React.RefObject<HTMLElement | null>;
  cardRef: React.RefObject<HTMLDialogElement | null>;
  /** The room around the machine changed, or the size of the picture did. */
  onRoom: () => void;
}

/**
 * Lets the card fill the whole window, also on phones. At first the machine
 * stays exactly where it was, and only then the window around it opens.
 */
export const useFull = ({ slotRef, cardRef, onRoom }: Parts) => {
  const [full, setFull] = React.useState(false);
  /** More room around the machine than usual, while the card grows. */
  const extraRef = React.useRef<Spare>(NONE);
  const frameRef = React.useRef(0);
  const roomRef = React.useRef(onRoom);
  React.useEffect(() => {
    roomRef.current = onRoom;
  });

  /** `open` runs from the place on the page, 0, to the whole window, 1. */
  const show = React.useCallback((open: number) => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card) return;
    const { top, left, bottom, right } = slot.getBoundingClientRect();
    const [width, height, rest] = [card.clientWidth, card.clientHeight, 1 - open];
    const sides = [top, width - right, height - bottom, left].map((side) => side * rest);
    extraRef.current = { above: sides[0], below: sides[2], aside: (sides[1] + sides[3]) / 2 };
    const radius = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0;
    card.style.clipPath = open < 1 ? `inset(${sides.map((side) => `${side}px`).join(" ")} round ${radius * rest}px)` : "";
    roomRef.current();
  }, [slotRef, cardRef]);

  const move = React.useCallback((to: 0 | 1, done: () => void) => {
    cancelAnimationFrame(frameRef.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(to);
      done();
      return;
    }
    let began = 0;
    const tick = (time: number) => {
      began ||= time;
      const part = Math.min((time - began) / 1000 / LONG, 1);
      show(to ? inOut(part) : 1 - inOut(part));
      if (part < 1) frameRef.current = requestAnimationFrame(tick);
      else done();
    };
    show(1 - to);
    frameRef.current = requestAnimationFrame(tick);
  }, [show]);

  const enter = React.useCallback(() => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card || card.dataset.full !== undefined) return;
    card.dataset.full = "";
    document.documentElement.style.overflow = "hidden";
    // A dialog has to be closed before it can lie above everything else.
    card.close();
    card.showModal();
    setFull(true);
    move(1, () => {});
  }, [slotRef, cardRef, move]);

  const leave = React.useCallback(() => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card || card.dataset.full === undefined) return;
    move(0, () => {
      card.close();
      card.setAttribute("open", "");
      delete card.dataset.full;
      card.style.clipPath = document.documentElement.style.overflow = "";
      extraRef.current = NONE;
      setFull(false);
      roomRef.current();
      card.querySelector<HTMLElement>("[data-expand]")?.focus({ preventScroll: true });
    });
  }, [slotRef, cardRef, move]);

  React.useEffect(() => {
    const card = cardRef.current;
    // Escape closes it, but slowly, back to its place.
    const cancel = (event: Event) => {
      event.preventDefault();
      leave();
    };
    // A browser may close it all the same when Escape is pressed again.
    const closed = () => {
      if (card && card.dataset.full !== undefined && !card.open) {
        card.setAttribute("open", "");
        leave();
      }
    };
    card?.addEventListener("cancel", cancel);
    card?.addEventListener("close", closed);
    return () => {
      card?.removeEventListener("cancel", cancel);
      card?.removeEventListener("close", closed);
      cancelAnimationFrame(frameRef.current);
      document.documentElement.style.overflow = "";
    };
  }, [cardRef, leave]);

  return { full, enter, leave, extraRef };
};
