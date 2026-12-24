import React from "react";
import styled from "@emotion/styled";
import { records } from "../../data/records.data";
import { color, ease, font, media, radius } from "../../theme/tokens";
import Browse from "./Browse";
import type { Pointed } from "./scene";
import { controls, hidePlayer, isAlive, showPlayer, useSession } from "./session";

const Section = styled.section`
  margin-bottom: 40px;
`;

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
const Wall = styled.h2`
  position: absolute;
  inset: 0 0 auto;
  padding: clamp(20px, 3cqw, 32px) clamp(20px, 3.4cqw, 40px);
  font: 600 clamp(40px, 13.4cqw, 160px) / 1 ${font.text};
  letter-spacing: -0.05em;
  text-align: right;
  white-space: nowrap;
  color: #d3cdc0;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;

  /* The crate stands behind the player here, below the lettering. */
  @container (max-width: 620px) {
    font-size: 17cqw;
    text-align: left;
  }
`;

/** What is on, or what to do. */
const Caption = styled.div`
  position: absolute;
  inset: auto clamp(20px, 3.4cqw, 40px) 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 44px;
  font-size: 15px;
  line-height: 22px;
  color: ${color.muted};
  pointer-events: none;
  transition: opacity 0.2s ease;

  &[data-hidden] {
    opacity: 0;
  }

  b {
    display: block;
    font-weight: 600;
    /* Khmer letters reach further down. */
    line-height: 28px;
    color: ${color.ink};
  }

  a {
    flex: none;
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 18px;
    border-radius: 22px;
    font-weight: 600;
    background: ${color.page};
    color: ${color.ink};
    pointer-events: auto;
    transition: background-color 0.2s ease;
  }

  ${media.hover} {
    a:hover {
      background: ${color.baseHover};
    }
  }

  a:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 2px;
  }

  /* Leaves the title its room. */
  @container (max-width: 520px) {
    a span {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    a {
      transition: none;
    }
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

/** A record player with a crate of favourite records. */
const RecordPlayer: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = React.useState(false);
  const { ready, status, pointed, volume } = useSession();

  React.useLayoutEffect(() => {
    let gone = false;
    const show = () => {
      // Without WebGL or a connection the page simply goes on without it.
      if (hostRef.current) showPlayer(hostRef.current).catch(() => !gone && setFailed(true));
    };
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        observer.disconnect();
        show();
      },
      { rootMargin: "700px 0px" }
    );
    // It may still be playing; otherwise it only loads for people who come near.
    if (isAlive()) show();
    else if (sectionRef.current) observer.observe(sectionRef.current);
    return () => {
      gone = true;
      observer.disconnect();
      hidePlayer();
    };
  }, []);

  if (failed) return null;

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
    <Section ref={sectionRef} id="on-repeat" aria-labelledby="records">
      <Card>
        <Wall id="records">On repeat</Wall>
        <Host ref={hostRef} />
        <Caption data-hidden={status.browsing === null ? undefined : ""} inert={status.browsing !== null}>
          {info ? (
            <p>
              <b>{info.title}</b>
              {status.failed ? "This preview is not available right now." : info.artist}
            </p>
          ) : (
            <p>
              <b>Songs I keep coming back to</b>
              Pick a record and it plays.
            </p>
          )}
          {info?.link && (
            <a href={info.link} target="_blank" rel="noreferrer" aria-label="Full song on Apple Music">
              <span>Full song on&nbsp;</span>Apple Music
            </a>
          )}
        </Caption>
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
    </Section>
  );
};

export default RecordPlayer;
