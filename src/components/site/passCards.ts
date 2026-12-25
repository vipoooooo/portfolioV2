/** Without a sign of scrolling for so many milliseconds, it has ended. */
const REST = 1500;

let arrive = () => {};

/**
 * Call before scrolling to a part of the home page. On phones every card holds
 * on to the page, and Safari would stop a jump at the first one on the way. So
 * none does until the page has arrived, or a finger takes over.
 */
export const passCards = () => {
  arrive();
  const { style } = document.documentElement;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  let timer = 0;
  arrive = () => {
    window.clearTimeout(timer);
    listeners.abort();
    style.removeProperty("scroll-snap-type");
  };
  const wait = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(arrive, REST);
  };
  style.setProperty("scroll-snap-type", "none");
  wait();
  window.addEventListener("scroll", wait, options);
  window.addEventListener("scrollend", () => arrive(), options);
  window.addEventListener("touchstart", () => arrive(), options);
};
