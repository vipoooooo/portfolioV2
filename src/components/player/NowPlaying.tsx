import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import { records } from "../../data/records.data";
import { useNarrow } from "../../hooks/useNarrow";
import { atNight, color, ease, media } from "../../theme/tokens";
import { controls, endSession, expandBar, useSession } from "./session";

const Bar = styled.div`
  position: fixed;
  z-index: 30;
  left: 50%;
  bottom: 24px;
  display: flex;
  align-items: center;
  height: 56px;
  max-width: calc(100vw - 32px);
  padding: 0 6px 0 8px;
  border-radius: 28px;
  background: ${color.raised};
  color: ${color.ink};
  box-shadow: 0 10px 30px ${color.shade};
  translate: -50% 0;

  /* A shadow alone does not lift it off a dark page. */
  ${atNight} {
    box-shadow: 0 0 0 1px ${color.edge}, 0 10px 30px ${color.shade};
  }

  /* Beside the Ask button: only the disc, until it is tapped. */
  ${media.narrow} {
    position: static;
    min-width: 0;
    translate: none;

    a > span,
    [data-pause] {
      transition: max-width 0.4s ${ease.out}, margin 0.4s ${ease.out},
        opacity 0.2s ease, background-color 0.2s ease;
    }

    &:not([data-expanded]) {
      a {
        padding-right: 0;
      }

      a > span,
      [data-pause] {
        max-width: 0;
        margin: 0;
        opacity: 0;
        overflow: hidden;
        visibility: hidden;
      }
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    animation: now-playing 0.3s ${ease.out};
  }

  @keyframes now-playing {
    from {
      opacity: 0;
      transform: translateY(24px);
    }
  }

  a {
    display: flex;
    align-items: center;
    min-width: 0;
    height: 44px;
    padding-right: 8px;
    border-radius: 22px;
    font-size: 13px;
    line-height: 18px;
    color: ${color.muted};
  }

  a > span {
    min-width: 0;
    max-width: 150px;
    margin-left: 10px;
  }

  b,
  small {
    display: block;
    overflow: hidden;
    font-size: inherit;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  b {
    font-weight: 600;
    /* Khmer letters reach further down. */
    line-height: 22px;
    color: ${color.ink};
  }

  img {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
  }

  @media (prefers-reduced-motion: no-preference) {
    img {
      animation: now-turning 1.8s linear infinite;
    }

    &:not([data-on]) img {
      animation-play-state: paused;
    }
  }

  @keyframes now-turning {
    to {
      transform: rotate(1turn);
    }
  }

  button {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    max-width: 44px;
    height: 44px;
    border-radius: 50%;
    transition: background-color 0.2s ease;
  }

  ${media.hover} {
    button:hover {
      background: ${color.base};
    }
  }

  a:focus-visible,
  button:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 1px;
  }

  @media (prefers-reduced-motion: reduce) {
    button,
    a > span,
    &[role] [data-pause] {
      transition: none;
    }
  }
`;

/** Keeps the music within reach on the pages without the record player. */
const NowPlaying: React.FC = () => {
  const { ready, shown, expanded, status } = useSession();
  const compact = useNarrow() && !expanded;
  const barRef = React.useRef<HTMLDivElement | null>(null);
  // Leaving this site, for the legacy one, ends the music.
  React.useEffect(() => endSession, []);
  React.useEffect(() => {
    if (!expanded) return;
    const fold = (event: PointerEvent) => {
      if (!barRef.current?.contains(event.target as Node)) expandBar(false);
    };
    document.addEventListener("pointerdown", fold);
    return () => document.removeEventListener("pointerdown", fold);
  }, [expanded]);

  if (!ready || shown || status.record === null) return null;
  const { title, artist, cover } = records[status.record];

  return (
    <Bar
      ref={barRef}
      role="group"
      aria-label="Now playing"
      data-on={status.on ? "" : undefined}
      data-expanded={expanded ? "" : undefined}
    >
      <Link
        to="/play#on-repeat"
        role={compact ? "button" : undefined}
        aria-expanded={compact ? false : undefined}
        aria-label={`${title}, ${artist}. ${compact ? "Show the song" : "Back to the record player"}`}
        onClick={(event) => {
          if (!compact) return;
          event.preventDefault();
          expandBar(true);
        }}
      >
        {cover && <img src={cover} alt="" />}
        <span>
          <b>{title}</b>
          <small>{artist}</small>
        </span>
      </Link>
      <button type="button" data-pause="" aria-label={status.on ? "Pause" : "Play"} onClick={controls.toggle}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <path d={status.on ? "M3 2h3.5v12H3zM9.5 2H13v12H9.5z" : "M4 1.8v12.4L14 8z"} />
        </svg>
      </button>
      <button type="button" aria-label="Stop the music" onClick={endSession}>
        <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M2 2l10 10M12 2L2 12" />
        </svg>
      </button>
    </Bar>
  );
};

export default NowPlaying;
