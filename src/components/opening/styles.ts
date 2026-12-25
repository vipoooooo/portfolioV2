import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import { color, ease, font, media, radius } from "../../theme/tokens";
import { stop } from "../site/paged";
import { PillLink } from "../site/ui";

/** Above the first card on a phone: the bar with the menu. */
const BAR = 74;
/** A phone on its side: the Ask button is beside the card. */
export const SIDEWAYS = "@media (max-width: 860px) and (max-height: 500px) and (orientation: landscape)";

/** The first screen of the site: a wall, with a card that hangs before it. */
export const Room = styled.div`
  position: relative;
  container-type: inline-size;
  height: 100svh;
  min-height: 520px;
  /* Up to the edge of the window, over the room that the page leaves there. */
  margin: -36px 0 72px;

  ${media.narrow} {
    height: calc(100svh - ${BAR}px - 60px);
    min-height: 430px;
    /* The words above the work begin right below the first screen. */
    margin: -20px 0 84px;
    padding-top: 20px;
  }

  ${SIDEWAYS} {
    height: calc(100svh - ${BAR}px);
    min-height: 260px;
  }
  ${stop(BAR)}

  /* Without the card there is nothing to leave room for. */
  &[data-plain] {
    height: auto;
    min-height: 0;
    padding: 36px 0 24px;

    [data-card-only] {
      display: none;
    }
  }
`;

/** The card says all of this. It is read out, and only seen where there is no card. */
export const Words = styled.div`
  h1 {
    font: 500 clamp(44px, 8.1cqw, 98px) / 1 ${font.display};
    letter-spacing: -0.045em;
    color: ${color.headline};
  }

  p {
    margin-top: 20px;
    font: 500 clamp(21px, 2.5cqw, 30px) / 1.25 ${font.display};
    letter-spacing: -0.02em;
    color: ${color.subhead};
  }

  [data-late] > & {
    position: absolute;
    top: 50%;
    right: 0;
    left: 0;
    text-align: center;
    animation: words-come 0.4s ease;
  }

  @keyframes words-come {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  [data-intro]:not([data-plain], [data-late]) > & > :is(h1, p) {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;

/** Where the card hangs. The picture itself is as wide as the window. */
export const Place = styled.div`
  position: absolute;
  inset: 5svh 0 max(13svh, 108px);

  ${media.narrow} {
    inset: 0 12% 24px;
  }

  ${SIDEWAYS} {
    /* Beside the Ask button. */
    inset: 0 0 14px 67%;
  }
`;

export const Picture = styled.canvas`
  position: absolute;
  top: 0;
  left: 0;
  display: block;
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

/** Above the picture. A tap on the card does the same, so it only comes for the keyboard. */
export const Tools = styled.div`
  position: absolute;
  z-index: 1;
  top: 36px;
  left: 0;

  [data-intro]:not([data-plain], [data-late]) > &:not(:focus-within) {
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  [data-plain] > & {
    position: static;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 32px;
  }

  /* Below the words, which are in the middle. */
  [data-late] > & {
    top: calc(50% + 190px);
    right: 0;
    display: flex;
    justify-content: center;
    animation: words-come 0.4s ease;
  }

  ${media.narrow} {
    top: 8px;
  }
`;

/** The back of the card, once it lies still in the hand. */
export const Back = styled.div`
  position: absolute;
  z-index: 2;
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

/** Below the wall, in the middle: there is more. */
export const More = styled(Link)`
  position: absolute;
  z-index: 1;
  bottom: 26px;
  left: 50%;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-left: -22px;
  border-radius: 50%;
  color: ${color.muted};
  transition: color 0.2s ease, background-color 0.2s ease, opacity 0.6s ease;

  html[data-opening] & {
    opacity: 0;
  }

  ${media.hover} {
    &:hover {
      background: ${color.base};
      color: ${color.ink};
    }
  }

  /* The Ask button is in this place there. */
  ${media.narrow} {
    display: none;
  }
`;
