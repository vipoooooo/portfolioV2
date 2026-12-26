import styled from "@emotion/styled";
import { color, font, media, radius } from "../../theme/tokens";

/** Keeps the place of the card on the page, also while that fills the window. */
export const Slot = styled.div`
  height: clamp(500px, 68vh, 720px);
  border-radius: ${radius.tile}px;

  ${media.narrow} {
    height: clamp(560px, 74vh, 700px);
  }

  /* On a page of its own, the machine is the page. */
  &[data-alone] {
    height: 100dvh;
    border-radius: 0;
  }
`;

/** The whole card is the machine, by day and at night, so its words stay light. */
export const Card = styled.dialog`
  position: relative;
  display: block;
  container-type: inline-size;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: inherit;
  background: #7a0603;
  color: #fff3e6;

  &[data-full] {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100dvh;
    border-radius: 0;
  }

  &::backdrop {
    background: none;
  }

  &:focus {
    outline: none;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  canvas:not([data-over=""], :not([data-over])) {
    cursor: pointer;
  }

  canvas:is([data-over="dial"], [data-over="strip"]) {
    cursor: grab;
  }

  canvas[data-over="held"] {
    cursor: grabbing;
  }
`;

/** Turns white for a moment with every photo. The scene sets how much. */
export const Veil = styled.div`
  position: absolute;
  inset: 0;
  opacity: 0;
  background: #fff8ec;
  pointer-events: none;
`;

/** The same part for the keyboard and for screen readers, over the real one. */
export const Part = styled.span`
  position: absolute;
  translate: -50% -50%;
  border-radius: 10px;
  pointer-events: none;

  &:has(:focus-visible) {
    outline: 3px solid #fff3e6;
    outline-offset: 5px;
    box-shadow: 0 0 0 5px ${color.focus};
  }

  &[data-round] {
    border-radius: 50%;
  }

  > * {
    display: block;
    margin: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
  }
`;

/**
 * Lies over the dial for fingers: here the page stays where it is, so that the
 * dial can be turned. Asking for that once the finger is down can be too late.
 */
export const Grip = styled.span`
  position: absolute;
  inset: 0;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;

  @media (pointer: coarse) {
    pointer-events: auto;
  }
`;

/** In the corner: lets the booth fill the window, or leads to the portfolio. */
export const Tools = styled.div`
  position: absolute;
  top: calc(16px + env(safe-area-inset-top));
  right: 16px;
  z-index: 1;

  ${media.narrow} {
    top: calc(10px + env(safe-area-inset-top));
    right: 10px;
  }

  > * {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 18px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    text-decoration: none;
    background: rgb(24 12 6 / 0.62);
    color: #fff3e6;
    box-shadow: inset 0 0 0 1px rgb(255 243 230 / 0.16);
    transition: background-color 0.2s ease;

    ${media.hover} {
      &:hover {
        background: rgb(24 12 6 / 0.85);
      }
    }

    &:focus-visible {
      outline: 2px solid #fff3e6;
      outline-offset: 3px;
    }
  }

  > button {
    justify-content: center;
    width: 44px;
    padding: 0;
    cursor: pointer;
  }

  svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (prefers-reduced-motion: reduce) {
    > * {
      transition: none;
    }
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
