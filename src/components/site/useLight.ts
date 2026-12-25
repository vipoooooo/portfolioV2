import { useEffect } from "react";
import { isNight, onNight } from "../../theme/night";
import { NIGHT_PAGE } from "../../theme/tokens";

/** A little longer than the colours take to change, in index.css. */
const TURNING_MS = 400;

/** What the styles cannot do by themselves when the light goes on or off. */
export const useLight = () => {
  useEffect(() => {
    const root = document.documentElement;
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    let timer = 0;
    // The bar of a phone's browser. By day it keeps its own colour.
    const paint = () => bar?.setAttribute("content", isNight() ? NIGHT_PAGE : "");
    const settle = () => delete root.dataset.turning;
    const stop = onNight(() => {
      paint();
      root.dataset.turning = "";
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, TURNING_MS);
    });
    paint();
    return () => {
      stop();
      window.clearTimeout(timer);
      settle();
    };
  }, []);
};
