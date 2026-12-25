import React from "react";
import { PAGED } from "../../theme/tokens";

/** Everything a swipe can come to rest at, from the top of the page down. */
const STOPS = "#main :is([data-intro], :has(> [data-card]), #about, [data-foot])";
/** Scrolling has ended after so many still milliseconds, if nobody says so. */
const REST = 160;
/** The same where the browser does say so. A slow phone may pause for long. */
const LONG_REST = 1500;

/**
 * Which stop the page is at. `past` says for each how far the page has gone
 * beyond where it rests; the long one before the last is read by scrolling on.
 */
export const stopAt = (past: number[]) => {
  const long = past.length - 2;
  if (long >= 0 && past[long] >= 0) return long;
  let nearest = 0;
  past.forEach((by, i) => {
    if (Math.abs(by) < Math.abs(past[nearest])) nearest = i;
  });
  return nearest;
};

/**
 * One swipe goes one stop further, however far or fast it is. The intro is so
 * close to the first card that a finger is past it before it lifts; so while
 * the page moves, only the neighbours of where it was can be rested at.
 */
export const useOneStop = () => {
  React.useEffect(() => {
    const paged = window.matchMedia(PAGED);
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    let shut: HTMLElement[] = [];
    let from = 0;
    let touching = false;
    let timer = 0;

    const open = () => {
      window.clearTimeout(timer);
      shut.forEach((stop) => stop.style.removeProperty("scroll-snap-align"));
      shut = [];
    };
    window.addEventListener("touchstart", (event) => {
      if (event.touches.length > 1) return;
      open();
      touching = true;
      from = window.scrollY;
      if (!paged.matches) return;
      const stops = [...document.querySelectorAll<HTMLElement>(STOPS)];
      if (!stops.length) return;
      const at = stopAt(
        stops.map(
          (stop) =>
            (parseFloat(getComputedStyle(stop).scrollMarginTop) || 0) -
            stop.getBoundingClientRect().top
        )
      );
      shut = stops.filter((_, i) => Math.abs(i - at) > 1);
      shut.forEach((stop) => stop.style.setProperty("scroll-snap-align", "none"));
    }, options);
    const rest = () => {
      window.clearTimeout(timer);
      if (!touching) timer = window.setTimeout(open, "onscrollend" in window ? LONG_REST : REST);
    };
    const lift = (event: TouchEvent) => {
      if (event.touches.length) return;
      touching = false;
      // A tap: a menu link may be about to scroll far.
      if (Math.abs(window.scrollY - from) < 1) open();
      else rest();
    };
    window.addEventListener("touchend", lift, options);
    window.addEventListener("touchcancel", lift, options);
    window.addEventListener("scroll", rest, options);
    window.addEventListener("scrollend", () => {
      if (!touching) open();
    }, options);
    return () => {
      listeners.abort();
      open();
    };
  }, []);
};
