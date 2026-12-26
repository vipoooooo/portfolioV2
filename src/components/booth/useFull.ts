import React from "react";
import { NONE, type Sides } from "./gaze";
import { step, type Motion } from "./grow";

/** How the picture lies in the canvas now. */
export interface Room {
  /** What lies outside the card while it grows, on each side, in pixels. */
  sides: Sides;
  /** It grows or shrinks, so the picture changes with every frame. */
  moving: boolean;
}
export const AT_HOME: Room = { sides: NONE, moving: false };

interface Parts {
  /** Keeps the place of the card on the page while it is away. */
  slotRef: React.RefObject<HTMLElement | null>;
  cardRef: React.RefObject<HTMLDialogElement | null>;
  /** The room around the machine changed, or the size of the picture did. */
  onRoom: () => void;
}

/**
 * Lets the card fill the whole window, also on phones. The canvas is as large as
 * the window all the way, and only the part inside the growing card is seen. The
 * machine is drawn for that part, so it begins and ends just where it is on the
 * page. It can be turned around half-way.
 */
export const useFull = ({ slotRef, cardRef, onRoom }: Parts) => {
  const [full, setFull] = React.useState(false);
  const roomRef = React.useRef(AT_HOME);
  /** From the place on the page, 0, to the whole window, 1. */
  const motionRef = React.useRef<Motion>({ at: 0, speed: 0 });
  const frameRef = React.useRef(0);
  const callRef = React.useRef(onRoom);
  React.useEffect(() => {
    callRef.current = onRoom;
  });

  const show = React.useCallback((moving: boolean) => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card) return;
    const { top, left, bottom, right } = slot.getBoundingClientRect();
    const rest = moving ? 1 - motionRef.current.at : 0;
    const sides = {
      above: top * rest, right: (card.clientWidth - right) * rest, below: (card.clientHeight - bottom) * rest, left: left * rest,
    };
    roomRef.current = { sides, moving };
    const radius = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0;
    const edges = [sides.above, sides.right, sides.below, sides.left].map((side) => `${side}px`).join(" ");
    card.style.clipPath = moving ? `inset(${edges} round ${radius * rest}px)` : "";
    // The arrow stays in the corner of what is seen.
    const tools = card.querySelector<HTMLElement>("[data-tools]");
    if (tools) tools.style.transform = moving ? `translate(${-sides.right}px, ${sides.above}px)` : "";
    callRef.current();
  }, [slotRef, cardRef]);

  const move = React.useCallback((to: 0 | 1, done: () => void) => {
    cancelAnimationFrame(frameRef.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      motionRef.current = { at: to, speed: 0 };
      done();
      return;
    }
    let last = 0;
    const tick = (time: number) => {
      motionRef.current = step(motionRef.current, to, last ? (time - last) / 1000 : 0);
      last = time;
      if (motionRef.current.at === to) return done();
      show(true);
      frameRef.current = requestAnimationFrame(tick);
    };
    show(true);
    frameRef.current = requestAnimationFrame(tick);
  }, [show]);

  const enter = React.useCallback(() => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card) return;
    // It may still be on its way back.
    if (card.dataset.full === undefined) {
      card.dataset.full = "";
      document.documentElement.style.overflow = "hidden";
      // A dialog has to be closed before it can lie above everything else.
      card.close();
      card.showModal();
    }
    setFull(true);
    move(1, () => show(false));
  }, [slotRef, cardRef, move, show]);

  const leave = React.useCallback(() => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card || card.dataset.full === undefined) return;
    setFull(false);
    move(0, () => {
      card.close();
      card.setAttribute("open", "");
      delete card.dataset.full;
      document.documentElement.style.overflow = "";
      show(false);
      card.querySelector<HTMLElement>("[data-expand]")?.focus({ preventScroll: true });
    });
  }, [slotRef, cardRef, move, show]);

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

  return { full, enter, leave, roomRef };
};
