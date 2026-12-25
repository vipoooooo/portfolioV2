import React from "react";
import styled from "@emotion/styled";
import { wallText } from "../shared/wallText";
import { whenNear } from "../shared/whenNear";
import { color, font, media, radius } from "../../theme/tokens";
import type { startScene } from "./scene";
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
  const [near, setNear] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const now = useMinute();

  // It only loads for people who come near.
  React.useEffect(() => whenNear(sectionRef.current, () => setNear(true)), []);

  React.useEffect(() => {
    if (!near) return;
    let gone = false;
    let scene: ReturnType<typeof startScene> | undefined;
    const start = async () => {
      const [{ startScene }, { loadFiles }] = await Promise.all([import("./scene"), import("./model")]);
      const files = await loadFiles();
      // The dial is printed with the site's own typeface.
      await document.fonts?.load("600 24px Inter").catch(() => {});
      const canvas = canvasRef.current;
      if (gone || !canvas) return;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      scene = startScene({ canvas, files, still, spare });
    };
    // Without WebGL or a connection the page simply goes on without it.
    start().catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      scene?.stop();
    };
  }, [near]);

  if (failed) return null;
  return (
    <section ref={sectionRef} aria-labelledby="clock">
      <Card data-card="">
        <Wall>
          <h2 id="clock">Phnom Penh</h2>
          <p>
            <time dateTime={stampTime(now)}>{sayTime(now)}</time>
            Where I live, {sayGap(new Date(now).getTimezoneOffset())}.
          </p>
        </Wall>
        <canvas ref={canvasRef} role="img" aria-label="A black table clock with a cream dial, showing the time in Phnom Penh" />
      </Card>
    </section>
  );
};

export default Clock;
