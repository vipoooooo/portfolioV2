import React from "react";
import styled from "@emotion/styled";
import { loadLetters } from "../shared/letters";
import { usePiece } from "../shared/usePiece";
import { media } from "../../theme/tokens";

/** It stands on the page itself, with room around it for its shadow and to turn. */
const Stand = styled.div`
  aspect-ratio: 5 / 3;

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    transition: opacity 0.4s ease;

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  &:not([data-here]) canvas {
    opacity: 0;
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

const FILES = ["clock.glb", "clock-floor.webp", "clock-shade.webp", "clock-window.webp"];

/** Free around the clock, in pixels. */
const spare = (width: number) => ({ above: width * 0.04, below: width * 0.09, aside: width * 0.13 });

/** What time it is where Viphou lives. A small thing: when it does not come, nothing is said about it. */
const Clock: React.FC = () => {
  const standRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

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
    <Stand ref={standRef} data-here={piece.phase === "here" ? "" : undefined}>
      <canvas key={piece.turn} ref={canvasRef} role="img" aria-label="A black table clock with a cream dial, showing the time in Phnom Penh" />
    </Stand>
  );
};

export default Clock;
