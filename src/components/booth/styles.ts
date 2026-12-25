import styled from "@emotion/styled";
import { color, font, media, radius } from "../../theme/tokens";

/** Keeps the place of the card on the page, also while that fills the window. */
export const Slot = styled.div`
  height: clamp(500px, 68vh, 720px);
  border-radius: ${radius.tile}px;

  ${media.narrow} {
    height: clamp(560px, 74vh, 700px);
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
  border-radius: ${radius.tile}px;
  background: #7a0603;
  color: #fff3e6;

  &[data-machine="1"] {
    background: #4a3212;
  }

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
    /* A finger to the side turns the machine; up and down is for the page. */
    touch-action: pan-y;
  }

  canvas:is([data-over="button"], [data-over="strip"]) {
    cursor: pointer;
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

export const Row = styled.div`
  position: absolute;
  inset: auto clamp(20px, 3.4cqw, 40px) calc(18px + env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 44px;
  font-size: 15px;
  line-height: 22px;
  pointer-events: none;
  isolation: isolate;

  /* The second booth is white, and the words are too. */
  &[data-trouble]::before {
    content: "";
    position: absolute;
    inset: -64px -40px -80px;
    z-index: -1;
    background: linear-gradient(to top, rgb(24 8 4 / 0.94) 45%, rgb(24 8 4 / 0.7) 70%, rgb(24 8 4 / 0));
  }

  p {
    color: #f3cbbb;
  }

  b {
    display: block;
    font-weight: 600;
    color: #fff3e6;
  }

  > div {
    display: flex;
    flex: none;
    gap: 8px;
  }

  button {
    height: 44px;
    padding: 0 18px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    white-space: nowrap;
    background: #fff3e6;
    color: #3a0b06;
    cursor: pointer;
    pointer-events: auto;
    transition: background-color 0.2s ease;
  }

  button[data-quiet] {
    background: rgb(40 4 2 / 0.55);
    color: #fff3e6;
    /* At night the wall is as dark as the button. */
    box-shadow: inset 0 0 0 1px rgb(255 243 230 / 0.16);
  }

  ${media.hover} {
    button:hover {
      background: #ffffff;
    }

    button[data-quiet]:hover {
      background: rgb(40 4 2 / 0.8);
    }
  }

  button:focus-visible {
    outline: 2px solid #fff3e6;
    outline-offset: 3px;
  }

  @container (max-width: 619px) {
    font-size: 14px;
    line-height: 19px;

    span {
      text-wrap: balance;
    }

    /* Two buttons need the whole row; what it says is still read aloud. */
    &[data-phase="done"] > p {
      display: none;
    }

    &[data-phase="done"] > div,
    &[data-phase="done"] button {
      flex: 1;
    }

    &[data-phase="done"] button {
      padding: 0 8px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
`;

/** The same button for the keyboard and for screen readers, over the real one. */
export const Part = styled.span`
  position: absolute;
  translate: -50% -50%;
  border-radius: 50%;
  pointer-events: none;

  &:has(:focus-visible) {
    outline: 3px solid #fff3e6;
    outline-offset: 5px;
    box-shadow: 0 0 0 5px ${color.focus};
  }

  > button {
    width: 100%;
    height: 100%;
    opacity: 0;
  }
`;

/** One key of the touch screen, for every kind of finger. */
export const Key = styled.button`
  position: absolute;
  opacity: 0;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;

  &[aria-disabled="true"] {
    cursor: default;
  }

  &:focus-visible {
    opacity: 1;
    border-radius: 10px;
    outline: 3px solid ${color.focus};
    outline-offset: 1px;
  }
`;

/** Turns the machine, and lets it fill the window. */
export const Tools = styled.div`
  position: absolute;
  top: calc(16px + env(safe-area-inset-top));
  right: 16px;
  z-index: 1;
  display: flex;
  gap: 8px;

  button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: rgb(24 12 6 / 0.62);
    color: #fff3e6;
    box-shadow: inset 0 0 0 1px rgb(255 243 230 / 0.16);
    cursor: pointer;
    transition: background-color 0.2s ease, opacity 0.2s ease;
  }

  button[aria-disabled="true"] {
    opacity: 0.4;
    cursor: default;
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

  ${media.hover} {
    button:not([aria-disabled="true"]):hover {
      background: rgb(24 12 6 / 0.85);
    }
  }

  button:focus-visible {
    outline: 2px solid #fff3e6;
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    button {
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
