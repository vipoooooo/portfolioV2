import React from "react";
import styled from "@emotion/styled";
import { ease, font, media } from "../../theme/tokens";
import { lineupFor } from "./lineupSize";
import type { Held } from "./scene";

/** Lies over the picture, which draws the darkness and the strips itself. */
const Room = styled.div`
  position: absolute;
  inset: 0;
  z-index: 2;
  color: #ffffff;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.12s ease, visibility 0s 0.12s;

  &[data-open] {
    opacity: 1;
    visibility: visible;
    /* The strips have to be there first. */
    transition: opacity 0.25s ease 0.6s, visibility 0s;
  }

  button {
    -webkit-tap-highlight-color: transparent;
  }

  button:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &[data-open] {
      transition: none;
    }
  }
`;

const Strip = styled.button`
  position: absolute;
  translate: -50% -50%;
  border-radius: 3px;
  cursor: pointer;

  /* The light around one that stays. */
  &::before {
    content: "";
    position: absolute;
    inset: -6px;
    border-radius: 8px;
    box-shadow: 0 0 0 2px #ffffff, 0 0 34px rgb(255 226 184 / 0.42);
    opacity: 0;
    transform: scale(0.98);
    transition: opacity 0.2s ease, transform 0.25s ${ease.out};
  }

  /* A finger may land between them. */
  &::after {
    content: "";
    position: absolute;
    inset: -12px;
  }

  &[data-chosen]::before {
    opacity: 1;
    transform: none;
  }

  svg {
    position: absolute;
    top: -17px;
    right: -17px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: rgb(20 18 16 / 0.85);
    box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.6);
    fill: none;
    stroke: transparent;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: background-color 0.2s ease;
  }

  &[data-chosen] svg {
    background: #ffffff;
    stroke: #121212;
  }

  @media (prefers-reduced-motion: reduce) {
    &::before,
    svg {
      transition: none;
    }
  }
`;

const Words = styled.div`
  position: absolute;
  inset: auto 20px auto;
  display: grid;
  justify-items: center;
  pointer-events: none;

  p {
    font: 400 15px/22px ${font.text};
    color: rgb(255 255 255 / 0.72);
  }

  button {
    height: 44px;
    min-width: 150px;
    margin-top: 12px;
    padding: 0 22px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    background: #ffffff;
    color: #121212;
    cursor: pointer;
    pointer-events: auto;
    transition: background-color 0.2s ease, opacity 0.2s ease;
  }

  button:disabled {
    opacity: 0.35;
    cursor: default;
  }

  ${media.hover} {
    button:not(:disabled):hover {
      background: #ece8df;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
`;

const Close = styled.button`
  position: absolute;
  top: calc(16px + env(safe-area-inset-top));
  right: 16px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.12);
  color: #ffffff;
  cursor: pointer;
  transition: background-color 0.2s ease;

  ${media.narrow} {
    top: calc(10px + env(safe-area-inset-top));
    right: 10px;
  }

  ${media.hover} {
    &:hover {
      background: rgb(255 255 255 / 0.22);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** The tap that opened it ends in a click, which would land on a strip here. In milliseconds. */
const SAME_TAP = 450;

interface Props {
  /** The strips from the left to the right, or null while they are in the tray. */
  held: Held[] | null;
  onToggle: (slot: number) => void;
  onSave: () => void;
  onClose: () => void;
}

/** The strips held up in the dark: all of them are kept, but for those that are left out. */
const Choose: React.FC<Props> = ({ held, onToggle, onSave, onClose }) => {
  const open = held !== null;
  const roomRef = React.useRef<HTMLDivElement | null>(null);
  const saveRef = React.useRef<HTMLButtonElement | null>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  // What was there last fades away with the room.
  const [strips, setStrips] = React.useState<Held[]>([]);
  if (held && held !== strips) setStrips(held);

  React.useLayoutEffect(() => {
    const room = roomRef.current;
    if (!room) return;
    const measure = () => setSize({ width: room.clientWidth, height: room.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(room);
    return () => observer.disconnect();
  }, []);

  // The focus goes to what most people want, and back to where it was.
  const before = React.useRef<Element | null>(null);
  const opened = React.useRef(0);
  React.useLayoutEffect(() => {
    const now = document.activeElement;
    if (open) {
      before.current = now;
      opened.current = performance.now();
      saveRef.current?.focus({ preventScroll: true });
      return;
    }
    const lost = now === document.body || roomRef.current?.contains(now);
    if (lost && before.current instanceof HTMLElement) before.current.focus({ preventScroll: true });
    before.current = null;
  }, [open]);

  const count = strips.length;
  const chosen = strips.filter((strip) => strip.chosen).length;
  const row = lineupFor(size.width, size.height, Math.max(count, 1));
  const words = count === 1 ? "Your photo strip"
    : chosen === count ? "Tap one to leave it out"
    : chosen ? `${chosen} of ${count} selected`
    : "Tap the ones you want to keep";

  return (
    <Room
      ref={roomRef}
      role="dialog"
      aria-label="Your photo strips"
      data-open={open ? "" : undefined}
      inert={!open}
      onClickCapture={(event) => performance.now() - opened.current < SAME_TAP && event.stopPropagation()}
      onClick={({ target, currentTarget }) => target === currentTarget && onClose()}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Only this closes, and not the window around it.
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      {strips.map(({ slot, chosen }, i) => (
        <Strip
          key={slot}
          type="button"
          {...(count > 1
            ? { role: "checkbox", "aria-checked": chosen, "aria-label": `Strip ${i + 1} of ${count}` }
            : { "aria-label": "Put it back" })}
          data-chosen={chosen ? "" : undefined}
          style={{ left: size.width / 2 + (i - (count - 1) / 2) * row.step, top: row.middle, width: row.width, height: row.height }}
          onClick={() => (count > 1 ? onToggle(slot) : onClose())}
        >
          {count > 1 && <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M8 13.4l3.4 3.4L18 9.8" /></svg>}
        </Strip>
      ))}
      <Words style={{ top: row.middle + row.height / 2 + 20 }}>
        <p aria-live="polite">{words}</p>
        <button ref={saveRef} type="button" disabled={!chosen} onClick={onSave}>
          {count === 1 ? "Save" : chosen === count ? "Save all" : "Save selected"}
        </button>
      </Words>
      <Close type="button" aria-label="Put them back" onClick={onClose}>
        <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M2 2l10 10M12 2L2 12" />
        </svg>
      </Close>
    </Room>
  );
};

export default Choose;
