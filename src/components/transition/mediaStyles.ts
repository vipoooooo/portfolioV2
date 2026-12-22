import { css } from "@emotion/react";
import { color } from "../../theme/tokens";

/** Base look of a box holding a project's shared picture: a tile or a hero. */
export const mediaBox = css`
  position: relative;
  overflow: hidden;
  contain: paint;
  background: ${color.base};

  [data-media="picture"] {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  [data-media="phone"] {
    position: absolute;
    left: 50%;
    overflow: hidden;
    aspect-ratio: 493 / 1010;
    border-radius: 15.4% / 7.5%;
    background: #111111;
    box-shadow: 0 24px 60px rgba(60, 50, 25, 0.18);
  }

  /* The recording is a wide frame with the phone in its middle. */
  [data-media="phone"] video {
    position: absolute;
    left: -110.95%;
    top: -3.47%;
    width: 321.3%;
    max-width: none;
  }

  /* While the picture travels, it may draw outside its box. */
  &[data-flying] {
    z-index: 5;
    overflow: visible;
    contain: none;
    transition: none;
    will-change: clip-path;
  }

  &[data-flying]::before {
    content: "";
    position: absolute;
    inset: var(--room);
    background: ${color.base};
  }

  &[data-flying] [data-media] {
    transform: none;
    transition: none;
    will-change: transform;
  }
`;
