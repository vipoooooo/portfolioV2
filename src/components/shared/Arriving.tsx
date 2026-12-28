import React from "react";
import styled from "@emotion/styled";
import { color, font, media, NARROW } from "../../theme/tokens";
import { partOf, sentFor, watchFiles } from "./files";
import { previews, type PieceName } from "./previews";
import type { Phase } from "./usePiece";

const NAMES: Record<PieceName, string> = {
  booth: "photo booth",
  player: "record player",
  statue: "bust",
  badge: "ID card",
};

/** After so many milliseconds it is fair to say that it takes long. */
export const SLOW = 6000;
/** Reading the files, once they are here, is this much of the way. */
const UNPACKING = 0.12;

/**
 * Lies below the canvas that comes after it, and shows a blurred picture of what
 * will be there. The canvas fades in over it.
 */
const Stage = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  /* The pictures go by the shape of the card. */
  container-type: size;

  & ~ canvas,
  & ~ [data-host] canvas {
    transition: opacity 0.4s ease;
  }

  &:not([data-phase="here"]) ~ canvas,
  &:not([data-phase="here"]) ~ [data-host] canvas {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    & ~ canvas,
    & ~ [data-host] canvas {
      transition: none;
    }
  }
`;

const Preview = styled.i`
  position: absolute;
  inset: 0;
  /* It goes once the piece covers it. */
  transition: opacity 0.3s ease 0.3s;

  [data-phase="here"] > & {
    opacity: 0;
  }

  /* The blurred one gets thin at its edges, so there is a sharper one below it. */
  &::before,
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--day) center / 100% 100% no-repeat;

    [data-light="off"] & {
      background-image: var(--night);
    }

    @media (max-width: ${NARROW}px) {
      background-image: var(--day-phone);

      [data-light="off"] & {
        background-image: var(--night-phone);
      }

      /* On a short screen the record player stands beside its crate. */
      @container (min-aspect-ratio: 13 / 20) {
        background-image: var(--day-short);

        [data-light="off"] & {
          background-image: var(--night-short);
        }
      }
    }
  }

  &::after {
    filter: blur(14px);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Say = styled.div`
  position: absolute;
  z-index: 1;
  top: 58%;
  left: 50%;
  display: grid;
  justify-items: center;
  gap: 14px;
  width: max-content;
  max-width: min(300px, calc(100% - 40px));
  padding: 14px 16px;
  border-radius: 20px;
  font: 500 15px/1.4 ${font.text};
  text-align: center;
  text-wrap: balance;
  /* It has to be readable on whatever is behind it. */
  background: ${color.page};
  color: ${color.ink};
  translate: -50% -50%;
  /* Whoever has a good connection never sees it. */
  animation: arriving-in 0.3s ease 0.5s backwards;

  &[data-large] {
    padding: 18px 20px;
  }

  button {
    min-height: 44px;
    padding: 0 20px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    background: ${color.ink};
    color: ${color.page};
    transition: opacity 0.2s ease;

    ${media.hover} {
      &:hover {
        opacity: 0.86;
      }
    }

    &:focus-visible {
      outline: 2px solid ${color.focus};
      outline-offset: 2px;
    }
  }

  [role="progressbar"] {
    width: 96px;
    height: 4px;
    overflow: hidden;
    border-radius: 2px;
    background: color-mix(in srgb, ${color.ink} 18%, transparent);

    i {
      display: block;
      height: 100%;
      border-radius: 2px;
      background: ${color.ink};
      transform-origin: 0 50%;
      transition: transform 0.3s ease;
    }
  }

  @keyframes arriving-in {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    [role="progressbar"] i {
      transition: none;
    }
  }
`;

interface Props {
  piece: PieceName;
  files: string[] | null;
  phase: Phase;
  again: () => void;
}

const listenOnline = (tell: () => void) => {
  window.addEventListener("online", tell);
  window.addEventListener("offline", tell);
  return () => {
    window.removeEventListener("online", tell);
    window.removeEventListener("offline", tell);
  };
};

/** How far it is. A second try starts anew, but the line only ever grows. */
const Progress: React.FC<{ piece: PieceName; files: string[] }> = ({ piece, files }) => {
  const list = files.join();
  const now = React.useSyncExternalStore(watchFiles, () => partOf(list.split(",")));
  const [most, setMost] = React.useState(now);
  if (now > most) setMost(now);
  // The code comes along with the files, so it never starts at nothing.
  const part = 0.06 + (1 - UNPACKING - 0.06) * Math.max(now, most);
  return (
    <div role="progressbar" aria-label={`Loading the ${NAMES[piece]}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
      <i style={{ transform: `scaleX(${part})` }} />
    </div>
  );
};

const inMegabytes = (bytes: number) => `${Math.max(bytes / 1e6, 0.1).toFixed(1)} MB`;

/** For whoever saves data: nothing comes before they say so. */
const Load: React.FC<{ piece: PieceName; files: string[]; onClick: () => void }> = ({ piece, files, onClick }) => {
  const bytes = React.useSyncExternalStore(watchFiles, () => sentFor(files));
  return <button type="button" onClick={onClick}>Load the {NAMES[piece]}, {inMegabytes(bytes)}</button>;
};

/** Stands in for a heavy piece until it is here, and speaks for it if it is not coming. */
const Arriving: React.FC<Props> = ({ piece, files, phase, again }) => {
  const online = React.useSyncExternalStore(listenOnline, () => navigator.onLine !== false);
  const [slow, setSlow] = React.useState(false);
  React.useEffect(() => {
    if (phase !== "coming") return;
    const timer = setTimeout(() => setSlow(true), SLOW);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [phase]);

  /** It was here before, and only has to be set up again: that is not loading. */
  const [known, setKnown] = React.useState(false);
  if (phase === "here" && !known) setKnown(true);
  const all = React.useSyncExternalStore(watchFiles, () => !!files && partOf(files) >= 1);
  const quiet = known && all;

  const name = NAMES[piece];
  const words = {
    away: "",
    asked: "",
    coming: !online
      ? `You’re offline. The ${name} comes as soon as you’re back.`
      : !slow ? "" : all ? "Almost there." : "Slow connection. It’s still on its way.",
    here: "",
    lost: `The ${name} did not load.`,
    never: `Your browser can’t show 3D, so the ${name} stays away.`,
  }[phase];
  return (
    <>
      <Stage data-phase={phase} aria-hidden="true">
        <Preview style={previews[piece] as React.CSSProperties} />
      </Stage>
      {((phase === "coming" && !quiet) || phase === "asked" || words) && (
        <Say data-large={words || phase === "asked" ? "" : undefined}>
          {phase === "coming" && files && !quiet && <Progress piece={piece} files={files} />}
          {phase === "asked" && files && <Load piece={piece} files={files} onClick={again} />}
          {words && <p role={phase === "lost" ? "alert" : undefined}>{words}</p>}
          {phase === "lost" && <button type="button" onClick={again}>Try again</button>}
        </Say>
      )}
    </>
  );
};

export default Arriving;
