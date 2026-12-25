import styled from "@emotion/styled";
import { wallText } from "../shared/wallText";
import { color, font, media, radius } from "../../theme/tokens";
import { SMALL } from "./sizes";

export const Room = styled.div`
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
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  canvas[data-over] {
    cursor: grab;
  }

  canvas[data-held] {
    cursor: grabbing;
  }
`;

/** Turns white for a moment with the photo. The scene sets how much. */
export const Veil = styled.div`
  position: absolute;
  inset: 0;
  opacity: 0;
  background: #ffffff;
  pointer-events: none;
`;

/** Lettering on the back wall, as in the other rooms. The card hangs before it. */
export const Wall = styled.div`
  position: absolute;
  inset: 0 0 auto;
  padding: clamp(20px, 3cqw, 32px) clamp(20px, 3.4cqw, 40px);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;

  h2 {
    /* A long name gets smaller letters, and is never cut. */
    font: 600 clamp(24px, calc(102cqw / var(--long)), 132px) / 1 ${font.text};
    display: flex;
    align-items: flex-end;
    height: clamp(40px, 10.4cqw, 126px);
    letter-spacing: -0.05em;
    white-space: nowrap;
    color: ${color.wall};
  }

  p {
    ${wallText}
    max-width: min(38cqw, 340px);
  }

  @container (max-width: ${SMALL}px) {
    h2 {
      height: 15.4cqw;
      font-size: min(15.4cqw, calc(172cqw / var(--long)));
    }

    p {
      /* Left of the cord. */
      max-width: 38cqw;
      font-size: 14px;
      line-height: 19px;
    }
  }
`;

/** Below the words on the wall; on a phone below the card, for the thumb. */
export const Tools = styled.div`
  position: absolute;
  top: calc(clamp(20px, 3cqw, 32px) + clamp(40px, 10.4cqw, 126px) + 96px);
  left: clamp(20px, 3.4cqw, 40px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  max-width: 40cqw;

  @container (max-width: ${SMALL}px) {
    inset: auto 16px 16px;
    flex-wrap: nowrap;
    justify-content: center;
    max-width: none;
  }

  > button {
    height: 44px;
    padding: 0 18px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    white-space: nowrap;
    background: ${color.dark};
    color: ${color.page};
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  > button[data-quiet] {
    background: ${color.raised};
    color: ${color.ink};
    box-shadow: inset 0 0 0 1px ${color.edge};
  }

  ${media.hover} {
    > button:hover {
      background: ${color.darkHover};
    }

    > button[data-quiet]:hover {
      background: ${color.baseHover};
    }
  }

  button:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    > button {
      transition: none;
    }
  }
`;

/** The colours to print in: four dots of ink. */
export const Inks = styled.div`
  display: flex;
  margin-right: 6px;

  button {
    display: grid;
    place-items: center;
    width: 38px;
    height: 44px;
    border-radius: 19px;
    cursor: pointer;
  }

  button::before {
    content: "";
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--ink-dot);
    box-shadow: 0 0 0 2px ${color.base}, 0 0 0 3px ${color.edge};
  }

  button[aria-checked="true"]::before {
    box-shadow: 0 0 0 2px ${color.base}, 0 0 0 4px ${color.ink};
  }
`;

/** Something real over a place on the card, which itself is only a picture. */
export const Over = styled.div`
  position: absolute;

  > * {
    display: block;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  input {
    /* Smaller letters, and phones would zoom in. */
    font: 500 16px/1 ${font.text};
    cursor: text;
  }

  [data-sign] {
    touch-action: none;
    cursor: crosshair;
  }

  &:has(button:focus-visible) {
    border-radius: 8px;
    outline: 2px solid ${color.focus};
  }

  [data-clear] {
    display: grid;
    place-items: center;
    opacity: 1;
    border-radius: 50%;
    color: #6b6b66;
    background: #eeefea;
  }
`;

export const Spoken = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;
