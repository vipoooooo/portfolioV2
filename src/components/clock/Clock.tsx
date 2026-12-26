import React from "react";
import styled from "@emotion/styled";
import Arriving from "../shared/Arriving";
import { loadLetters } from "../shared/letters";
import { usePiece } from "../shared/usePiece";
import { color, media } from "../../theme/tokens";
import { sayGap, sayTime, stampTime } from "./time";

/** It stands on the page itself, with room around it for its shadow and to turn. */
const Stand = styled.figure`
  margin: 0;
  text-align: center;

  > div {
    position: relative;
    aspect-ratio: 5 / 3;
  }

  canvas {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  canvas[data-held] {
    cursor: grabbing;
  }

  ${media.narrow} {
    canvas {
      cursor: auto;
    }
  }

  figcaption {
    font-size: 15px;
    line-height: 22px;
    text-wrap: balance;
    color: ${color.muted};
  }

  time {
    display: block;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: ${color.ink};
  }
`;

const FILES = ["clock.glb", "clock-floor.webp", "clock-shade.webp", "clock-window.webp"];

/** Free around the clock, in pixels. */
const spare = (width: number) => ({ above: width * 0.04, below: width * 0.09, aside: width * 0.13 });

/** The time now, and again at the start of every minute. */
const useMinute = () => {
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      timer = setTimeout(() => {
        setNow(Date.now());
        wait();
      }, 60_000 - (Date.now() % 60_000) + 20);
    };
    // A computer that slept may be hours behind.
    const back = () => document.visibilityState === "visible" && setNow(Date.now());
    wait();
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  return now;
};

/** What time it is where Viphou lives. */
const Clock: React.FC = () => {
  const standRef = React.useRef<HTMLElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const now = useMinute();

  const piece = usePiece({
    ref: standRef,
    files: FILES,
    code: () => Promise.all([import("./scene"), import("./model")]),
    start: async ([{ startScene }, { loadFiles }], gone) => {
      // The dial is printed with the site's own typeface.
      const [files] = await Promise.all([loadFiles(), loadLetters("600 24px Inter")]);
      const canvas = canvasRef.current;
      if (gone() || !canvas) return null;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return startScene({ canvas, files, still, spare });
    },
  });

  return (
    <Stand ref={standRef}>
      <div>
        <Arriving piece="clock" files={FILES} phase={piece.phase} again={piece.again} />
        <canvas key={piece.turn} ref={canvasRef} role="img" aria-label="A black table clock with a cream dial, showing the time in Phnom Penh" />
      </div>
      <figcaption>
        <time dateTime={stampTime(now)}>{sayTime(now)}</time>
        Phnom Penh, {sayGap(new Date(now).getTimezoneOffset())}
      </figcaption>
    </Stand>
  );
};

export default Clock;
