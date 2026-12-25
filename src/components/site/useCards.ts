import React from "react";
import { PAGED } from "../../theme/tokens";
import { SMALL } from "./paged";

/** How large a card is, `past` screens beyond where it rests, and from where. */
export const cardAt = (past: number) => ({
  scale: 1 - (1 - SMALL) * Math.min(Math.abs(past), 1),
  origin: past < 0 ? "50% 0" : "50% 100%",
});

/**
 * Cards grow and shrink with the scroll by CSS alone. Older browsers, such as
 * Safari before 26, do not know how, so there it is done here.
 */
export const useCards = () => {
  React.useEffect(() => {
    if (window.CSS?.supports?.("animation-timeline: view()")) return;
    const paged = window.matchMedia(PAGED);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const place = () => {
      frame = 0;
      const on = paged.matches && !still.matches;
      document.querySelectorAll<HTMLElement>("#main [data-card]").forEach((card) => {
        const outside = card.parentElement;
        if (!on || !outside) {
          card.style.scale = "";
          return;
        }
        const { top, height } = outside.getBoundingClientRect();
        const middle = (window.innerHeight - height) / 2;
        const { scale, origin } = cardAt((middle - top) / ((window.innerHeight + height) / 2));
        card.style.transformOrigin = origin;
        card.style.scale = String(scale);
      });
    };
    const wake = () => {
      frame ||= requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);
};
