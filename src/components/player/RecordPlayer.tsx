import React from "react";
import { wallText } from "../shared/wallText";
import Arriving from "../shared/Arriving";
import { usePiece } from "../shared/usePiece";
import styled from "@emotion/styled";
import { records } from "../../data/records.data";
import { color, ease, font, media, radius } from "../../theme/tokens";
import Browse from "./Browse";
import type { Pointed } from "./scene";
import { controls, endSession, hidePlayer, isAlive, loadPlayer, seePlayer, showPlayer, useSession } from "./session";

const Card = styled.div`
  position: relative;
  container-type: inline-size;
  height: clamp(500px, 68vh, 720px);
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.base};

  ${media.narrow} {
    height: clamp(560px, 74vh, 700px);
  }

  canvas {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  canvas:is([data-over="sleeve"], [data-over="crate"], [data-over="start"], [data-over="back"], [data-over="next"], [data-over="speed"]) {
    cursor: pointer;
  }

  canvas:is([data-over="arm"], [data-over="disc"], [data-over="fader"]) {
    cursor: grab;
  }

  canvas[data-held] {
    cursor: grabbing;
  }
`;

/** Lettering on the back wall, as behind the sculpture. */
const Wall = styled.div`
  position: absolute;
  inset: 0 0 auto;
  padding: clamp(20px, 3cqw, 32px) clamp(20px, 3.4cqw, 40px);
  text-align: right;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;

  /* The crate stands behind the player here, below the lettering. */
  @container (max-width: 620px) {
    text-align: left;
  }

  h2 {
    font: 600 clamp(40px, 13.4cqw, 160px) / 1 ${font.text};
    letter-spacing: -0.05em;
    white-space: nowrap;
    color: ${color.wall};

    @container (max-width: 620px) {
      font-size: 17cqw;
    }
  }

  p {
    ${wallText}
  }

  b {
    display: block;
    font-weight: 600;
    color: ${color.ink};
  }
`;

/** Where the whole song is. */
const Full = styled.a`
  position: absolute;
  right: clamp(20px, 3.4cqw, 40px);
  bottom: 22px;
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0 18px;
  border-radius: 22px;
  font-size: 15px;
  font-weight: 600;
  background: ${color.page};
  color: ${color.ink};
  transition: background-color 0.2s ease, opacity 0.2s ease;

  &[data-hidden] {
    opacity: 0;
  }

  ${media.hover} {
    &:hover {
      background: ${color.baseHover};
    }
  }

  &:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Names what is pointed at, right above it. */
const Tip = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  padding: 9px 12px;
  border-radius: 10px;
  font: 500 13px/18px ${font.text};
  white-space: nowrap;
  background: ${color.ink};
  color: ${color.page};
  pointer-events: none;

  @media (prefers-reduced-motion: no-preference) {
    transform-origin: 50% 100%;
    animation: record-tip 0.15s ${ease.out};
  }

  @keyframes record-tip {
    from {
      opacity: 0;
      scale: 0.96;
    }
  }
`;

/** The same controls for the keyboard. They only show while they are used. */
const Keys = styled.div`
  position: absolute;
  left: 50%;
  bottom: 18px;
  display: flex;
  gap: 4px;
  max-width: calc(100% - 16px);
  padding: 4px;
  border-radius: 26px;
  background: ${color.page};
  translate: -50% 0;

  &:not(:focus-within) {
    opacity: 0;
    pointer-events: none;
  }

  button,
  label {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 14px;
    border-radius: 22px;
    font: 500 14px/1 ${font.text};
    white-space: nowrap;
    color: ${color.ink};
  }

  button:focus-visible,
  input:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 1px;
  }

  input {
    width: 72px;
    accent-color: ${color.ink};
  }

  @container (max-width: 520px) {
    button {
      padding: 0 9px;
      font-size: 13px;
    }

    label {
      display: none;
    }
  }
`;

const Spoken = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

/** The player itself is put in here. It outlives the page. */
const Host = styled.div`
  display: contents;
`;

const FILES = ["record-player.glb", "record-deck-floor.webp", "record-deck-shade.webp", "record-crate-floor.webp", "record-crate-shade.webp"];

/** A record player with a crate of favourite records. */
const RecordPlayer: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const { ready, status, pointed, volume } = useSession();

  const piece = usePiece({
    ref: sectionRef,
    files: FILES,
    code: loadPlayer,
    // It may still be playing.
    already: () => {
      if (!isAlive() || !hostRef.current) return null;
      void showPlayer(hostRef.current);
      return { stop: hidePlayer, shown: Promise.resolve() };
    },
    start: async () => {
      const shown = hostRef.current && (await showPlayer(hostRef.current));
      return shown && { stop: hidePlayer, shown: shown.first };
    },
    onCrash: endSession,
  });

  // When the page goes while it is still loading.
  React.useLayoutEffect(() => hidePlayer, []);
  React.useEffect(() => {
    const sight = new IntersectionObserver(([{ isIntersecting }]) => seePlayer(isIntersecting));
    if (sectionRef.current) sight.observe(sectionRef.current);
    return () => sight.disconnect();
  }, []);

  const info = status.record === null ? null : records[status.record];
  const tipFor = ({ thing }: Pointed) => {
    if (thing.kind === "sleeve") {
      const { title, artist } = records[thing.record];
      return thing.record === status.record ? "Put it back" : `${title}, ${artist}`;
    }
    return {
      crate: "Look through all the records",
      arm: info ? "Drag the needle to any part of the song" : "Pick a record first",
      disc: status.on ? "Tap to pause, or spin it by hand" : "Tap to play",
      back: `Back to ${nameOf(-1)}`,
      next: `Next: ${nameOf(1)}`,
      start: status.on ? "Pause" : info ? "Play" : "Play the first record",
      speed: status.speed === 33 ? "Switch to 45, faster" : "Back to 33, as it should be",
      fader: `Volume ${Math.round(volume * 100)}%`,
    }[thing.kind];
  };
  const nameOf = (by: number) => {
    const now = status.record ?? (by > 0 ? -1 : 0);
    return records[(now + by + records.length) % records.length].title;
  };

  return (
    <section ref={sectionRef} id="on-repeat" aria-labelledby="records">
      <Card data-card="">
        <Arriving piece="player" files={FILES} phase={piece.phase} again={piece.again} />
        <Wall>
          <h2 id="records">On repeat</h2>
          <p>
            <b>{info ? info.title : "Songs I keep coming back to"}</b>
            {!info
              ? "Pick a record and it plays."
              : status.failed
                ? "This preview is not available right now."
                : info.artist}
          </p>
        </Wall>
        <Host ref={hostRef} data-host="" />
        {info?.link && (
          <Full
            href={info.link}
            target="_blank"
            rel="noreferrer"
            data-hidden={status.browsing === null ? undefined : ""}
            inert={status.browsing !== null}
          >
            Full song on Apple Music
          </Full>
        )}
        <Spoken role="status">
          {info && `${status.on ? "Playing" : "Paused"}: ${info.title}, ${info.artist}`}
        </Spoken>
        {ready && <Browse />}
        {pointed && (
          <Tip
            key={`${pointed.thing.kind}${"record" in pointed.thing ? pointed.thing.record : ""}`}
            role="tooltip"
            style={{
              translate: `clamp(8px, ${pointed.x}px - 50%, 100cqw - 100% - 8px) max(8px, ${pointed.y}px - 100% - 8px)`,
            }}
          >
            {tipFor(pointed)}
          </Tip>
        )}
        {ready && (
          <Keys role="group" aria-label="Record player" inert={status.browsing !== null}>
            <button type="button" onClick={() => controls.skip(-1)}>Previous</button>
            <button type="button" onClick={() => controls.toggle()}>
              {status.on ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={() => controls.skip(1)}>Next</button>
            <button type="button" onClick={() => controls.browse()}>Browse</button>
            <button
              type="button"
              onClick={() => controls.setSpeed(status.speed === 33 ? 45 : 33)}
            >
              {status.speed === 33 ? "Speed 33" : "Speed 45"}
            </button>
            <label>
              Volume&nbsp;
              <input
                type="range" min="0" max="1" step="0.05" value={volume}
                onChange={(event) => controls.setVolume(Number(event.target.value))}
              />
            </label>
          </Keys>
        )}
      </Card>
    </section>
  );
};

export default RecordPlayer;
