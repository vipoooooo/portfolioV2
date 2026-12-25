import React from "react";
import styled from "@emotion/styled";
import { color, media } from "../../theme/tokens";
import { handleAt } from "./scrollHandleSize";

/** How long it stays after the last movement. */
const LINGER = 900;

/**
 * Floats over the page, so it takes no room. Touch screens keep their own,
 * which already works this way. The browser's bar is hidden in index.css.
 */
const Handle = styled.div`
  display: none;
  position: fixed;
  top: 0;
  right: 0;
  z-index: 45;
  width: 14px;
  opacity: 0;
  pointer-events: none;
  touch-action: none;
  transition: opacity 0.2s ease;

  &::after {
    content: "";
    position: absolute;
    inset: 0 3px 0 auto;
    width: 7px;
    border-radius: 4px;
    background: color-mix(in srgb, ${color.ink} 36%, transparent);
    transition: background-color 0.2s ease;
  }

  &[data-shown] {
    opacity: 1;
    pointer-events: auto;
  }

  &[data-held]::after {
    background: color-mix(in srgb, ${color.ink} 60%, transparent);
  }

  ${media.hover} {
    display: block;

    &:hover::after {
      background: color-mix(in srgb, ${color.ink} 60%, transparent);
    }
  }
`;

const startHandle = (handle: HTMLElement) => {
  let timer = 0;
  let isOver = false;
  let ratio = 1;
  let grip: { y: number; scroll: number } | null = null;

  const hide = () => delete handle.dataset.shown;
  const linger = () => {
    window.clearTimeout(timer);
    if (!isOver && !grip) timer = window.setTimeout(hide, LINGER);
  };

  const follow = () => {
    const spot = handleAt(
      window.scrollY,
      window.innerHeight,
      document.documentElement.scrollHeight
    );
    // Going to another page also scrolls, but nobody asked to.
    if (!spot || "moving" in document.body.dataset) {
      hide();
      return;
    }
    ratio = spot.ratio;
    handle.style.height = `${spot.length}px`;
    handle.style.transform = `translateY(${spot.top}px)`;
    handle.dataset.shown = "";
    linger();
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener("scroll", follow, { signal, passive: true });
  handle.addEventListener("pointerenter", () => {
    isOver = true;
    linger();
  }, { signal });
  handle.addEventListener("pointerleave", () => {
    isOver = false;
    linger();
  }, { signal });
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    // Otherwise the drag selects text.
    event.preventDefault();
    grip = { y: event.clientY, scroll: window.scrollY };
    handle.dataset.held = "";
    handle.setPointerCapture(event.pointerId);
  }, { signal });
  handle.addEventListener("pointermove", (event) => {
    if (!grip) return;
    const top = grip.scroll + (event.clientY - grip.y) * ratio;
    window.scrollTo({ top, behavior: "instant" });
  }, { signal });
  const release = () => {
    grip = null;
    delete handle.dataset.held;
    linger();
  };
  handle.addEventListener("pointerup", release, { signal });
  handle.addEventListener("pointercancel", release, { signal });

  return () => {
    listeners.abort();
    window.clearTimeout(timer);
  };
};

/** The page's scroll bar: only a handle, and only while scrolling. */
const ScrollHandle: React.FC = () => {
  const ref = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => ref.current ? startHandle(ref.current) : undefined, []);
  return <Handle ref={ref} aria-hidden="true" />;
};

export default ScrollHandle;
