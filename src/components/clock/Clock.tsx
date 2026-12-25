import React from "react";
import styled from "@emotion/styled";
import { wallText } from "../shared/wallText";
import Arriving from "../shared/Arriving";
import { loadLetters } from "../shared/letters";
import { usePiece } from "../shared/usePiece";
import { color, font, media, radius } from "../../theme/tokens";
import { sayGap, sayTime, stampTime } from "./time";

const Card = styled.div`
  position: relative;
  container-type: inline-size;
  height: clamp(500px, 68vh, 720px);
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.base};

  /* The clock is wide and low, so a phone needs no tall room for it. */
  @media (max-width: 620px) {
    height: 400px;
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
`;

/** Lettering on the back wall, as in the other rooms. */
const Wall = styled.div`
  position: absolute;
  inset: 0 0 auto;
  padding: clamp(20px, 3cqw, 32px) clamp(20px, 3.4cqw, 40px);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;

  h2 {
    font: 600 clamp(40px, 13.4cqw, 160px) / 1 ${font.text};
    letter-spacing: -0.05em;
    white-space: nowrap;
    color: ${color.wall};
  }

  @container (max-width: 620px) {
    h2 {
      font-size: 15.4cqw;
    }
  }

  p {
    ${wallText}
  }

  time {
    display: block;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: ${color.ink};
  }
`;

const FILES = ["clock.glb", "clock-floor.webp", "clock-shade.webp", "clock-window.webp"];

/** Room for the wall with its words above the clock, in pixels. */
const spare = (width: number) =>
  width <= 620
    ? { above: width * 0.154 + 104, below: 40, aside: 22 }
    : { above: Math.min(width * 0.134, 160) + 104, below: 52, aside: width * 0.16 };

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
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const now = useMinute();

  const piece = usePiece({
    ref: sectionRef,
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
    <section ref={sectionRef} aria-labelledby="clock">
      <Card data-card="">
        <Arriving piece="clock" files={FILES} phase={piece.phase} again={piece.again} />
        <Wall>
          <h2 id="clock">Phnom Penh</h2>
          <p>
            <time dateTime={stampTime(now)}>{sayTime(now)}</time>
            Where I live, {sayGap(new Date(now).getTimezoneOffset())}.
          </p>
        </Wall>
        <canvas key={piece.turn} ref={canvasRef} role="img" aria-label="A black table clock with a cream dial, showing the time in Phnom Penh" />
      </Card>
    </section>
  );
};

export default Clock;
