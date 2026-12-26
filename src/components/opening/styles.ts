import styled from "@emotion/styled";
import { ease, media, radius } from "../../theme/tokens";
import { PillLink } from "../site/ui";

/** What the page leaves free for the card: a column beside the work, or a room above it. */
export const Room = styled.div`
  min-width: 0;

  /* Without the card there is nothing to leave room for. */
  &[data-plain] {
    height: auto;
    min-height: 0;
    flex: none;
  }
`;

/**
 * The wall behind the page, as wide as the window. Its place and its size are
 * measured, see `useWall`.
 */
export const Wall = styled.div`
  position: absolute;
  pointer-events: none;

  &[hidden] {
    display: none;
  }
`;

/** What is seen of it stays in the window for as long as the wall is there. */
export const Frame = styled.div`
  position: sticky;
  top: 0;
`;

/** Where the card hangs. */
export const Place = styled.div`
  position: absolute;
`;

export const Picture = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: auto;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  /* No mask: some screens would cut the light off, see fadeOut in spotlight.ts. */

  &[data-over] {
    cursor: grab;
  }

  &[data-held] {
    cursor: grabbing;
  }
`;

/** A tap on the card does the same, so this only comes for the keyboard. */
export const Tools = styled.div`
  position: absolute;
  z-index: 1;
  pointer-events: auto;

  &:not(:focus-within) {
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;

/** The back of the card, once it lies still in the hand. */
export const Back = styled.div`
  position: absolute;
  z-index: 2;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(4px, 3cqw, 8px);
  container-type: inline-size;
  animation: back-comes 0.3s ${ease.outCubic} backwards;

  @keyframes back-comes {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  &:focus-visible {
    outline: 0;
  }

  a,
  button {
    -webkit-tap-highlight-color: transparent;
  }
`;

/** Printed on the card, so it has the colours of the card and not of the page. */
export const Answer = styled(PillLink)`
  width: 100%;
  height: 44px;
  font-size: clamp(13px, 6cqw, 15px);
  background: #fbfcfb;
  color: #3c4025;

  &[data-quiet] {
    background: rgb(251 252 251 / 0.14);
    color: #fbfcfb;
  }

  ${media.hover} {
    &:hover {
      background: #ffffff;
    }

    &[data-quiet]:hover {
      background: rgb(251 252 251 / 0.24);
    }
  }

  &:focus-visible {
    outline-color: #fbfcfb;
  }
`;

export const Others = styled.div`
  display: flex;
  gap: 1.5cqw;
  font-size: 13px;
  font-weight: 500;
  color: #d3d8a4;

  > * {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 clamp(5px, 4cqw, 12px);
    border-radius: ${radius.card}px;
    transition: color 0.2s ease;
  }

  ${media.hover} {
    > *:hover {
      color: #ffffff;
    }
  }

  > *:focus-visible {
    outline-color: #fbfcfb;
    outline-offset: -3px;
  }
`;
