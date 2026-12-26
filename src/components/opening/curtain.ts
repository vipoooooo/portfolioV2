import { setNight, wantsDay } from "../../theme/night";

const root = () => document.documentElement;

/**
 * While the opening is played, the page is empty.
 * index.html decides that before anything is painted, and the styles of the
 * page follow it: see `late` in tokens.ts.
 */
export const isClosed = () => root().dataset.opening !== undefined;
export const openCurtain = () => delete root().dataset.opening;

/** Calls `go` once the page can be seen: at once, if nothing is played. */
export const whenOpen = (go: () => void) => {
  if (!isClosed()) return go();
  const watch = new MutationObserver(() => {
    if (isClosed()) return;
    watch.disconnect();
    go();
  });
  watch.observe(root(), { attributes: true, attributeFilter: ["data-opening"] });
};

/** Out goes the light, unless someone wants it on. */
export const lightsOut = () => {
  if (!wantsDay()) setNight(true);
};

/** Only a hand on the page counts, not a shortcut of the browser. */
const isShortcut = (event: Event) =>
  event instanceof KeyboardEvent && (event.metaKey || event.ctrlKey || event.altKey);

/** On a phone the page moves a few pixels by itself, to where it rests. */
const SETTLES = 24;
const isSettling = (event: Event) => event.type === "scroll" && window.scrollY < SETTLES;

/** Calls `go` once someone does anything at all. Returns a way to stop. */
export const whenTouched = (go: () => void) => {
  const listeners = new AbortController();
  const act = (event: Event) => {
    if (isShortcut(event) || isSettling(event)) return;
    listeners.abort();
    go();
  };
  for (const kind of ["wheel", "touchmove", "pointerdown", "keydown", "scroll"])
    window.addEventListener(kind, act, { signal: listeners.signal, passive: true, capture: true });
  return () => listeners.abort();
};

/** Resolves once someone can see the page. */
export const whenSeen = () =>
  new Promise<void>((done) => {
    if (!document.hidden) return done();
    const look = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", look);
      done();
    };
    document.addEventListener("visibilitychange", look);
  });
