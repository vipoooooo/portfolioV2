import { reach } from "./reach";

/** The scrolling has ended when nothing moved for so many milliseconds. */
const REST = 160;

let held: Promise<unknown> | null = null;

/** Someone came for one thing, so all others wait until this is over. */
export const holdOthers = (until: Promise<unknown>) => {
  held = until;
  void until.then(() => {
    if (held === until) held = null;
  });
};

/** Resolves when nobody came for one thing alone, or once that is over. */
export const afterOthers = async () => {
  await held;
};

/**
 * Starts something heavy once, for people who come near it. Starting it holds
 * up the page for a moment, so it waits until the scrolling rests; and whoever
 * only passes on the way to another part never loads it. The `first` one does not
 * wait for `holdOthers`.
 */
export const whenNear = (element: Element | null, start: () => void, first = false) => {
  let near = false;
  let moved = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    near = false;
    clearTimeout(timer);
    observer.disconnect();
    window.removeEventListener("scroll", move);
  };
  const look = () => {
    clearTimeout(timer);
    if (!near) return;
    const left = moved + REST - performance.now();
    if (left > 0) {
      timer = setTimeout(look, left);
      return;
    }
    if (held && !first) return void held.then(look);
    stop();
    start();
  };
  const move = () => {
    moved = performance.now();
  };
  const observer = new IntersectionObserver(
    ([{ isIntersecting }]) => {
      near = isIntersecting;
      look();
    },
    { rootMargin: `${reach().near}px 0px` }
  );
  window.addEventListener("scroll", move, { passive: true });
  if (element) observer.observe(element);
  return stop;
};
