import React from "react";
import styled from "@emotion/styled";
import { useLocation } from "react-router-dom";
import { ease, media } from "../../theme/tokens";
import { isPart } from "./parts";

/**
 * On small screens the music and the Ask button share one row. It moves with
 * the page: out of sight on the way down, back again on the way up, as far and
 * as fast as someone scrolls.
 */
const Row = styled.div`
  display: contents;

  ${media.narrow} {
    position: fixed;
    z-index: 30;
    inset: auto 0 18px;
    display: flex;
    justify-content: center;
    gap: 8px;
    padding: 0 8px;
    pointer-events: none;
    transition: transform 0.4s ${ease.out};

    > * {
      pointer-events: auto;
    }

    /* With the keyboard it stays, so that nobody lands on something hidden. */
    &:has(:focus-visible) {
      transform: none !important;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Below the row: its distance to the edge, and room for its shadow. */
const BELOW = 18 + 48;
/** A new page moves the scroll by itself, for so many milliseconds. */
const ARRIVING = 700;

const Dock: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { key, hash } = useLocation();
  /** A link to one thing on a page: that needs all the room there is. */
  const aside = hash !== "" && !isPart(hash);
  const rowRef = React.useRef<HTMLDivElement | null>(null);
  const moved = React.useRef(0);
  const arrived = React.useRef(0);

  React.useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    arrived.current = performance.now();
    moved.current = aside ? row.offsetHeight + BELOW : 0;
    // Here it does glide, as nobody's finger is moving it.
    row.style.removeProperty("transition");
    if (aside) row.style.transform = `translateY(${moved.current}px)`;
    else row.style.removeProperty("transform");
  }, [key, aside]);

  React.useEffect(() => {
    // Phones bounce past both ends; that is not scrolling.
    const place = () => {
      const last = document.documentElement.scrollHeight - window.innerHeight;
      return Math.max(Math.min(window.scrollY, last), 0);
    };
    let before = place();
    const follow = () => {
      const row = rowRef.current;
      const now = place();
      const by = now - before;
      before = now;
      if (!row || !by || performance.now() - arrived.current < ARRIVING) return;
      const gone = row.offsetHeight + BELOW;
      // Never further than the page itself, so it is always there at the top.
      const to = Math.max(Math.min(moved.current + by, gone, now), 0);
      if (to === moved.current) return;
      moved.current = to;
      row.style.transition = "none";
      row.style.transform = `translateY(${to}px)`;
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  return <Row ref={rowRef}>{children}</Row>;
};

export default Dock;
