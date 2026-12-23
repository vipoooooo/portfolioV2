import { css } from "@emotion/react";
import { color } from "../../theme/tokens";
import { GLOW } from "./measure";

/** Base look of a box holding a project's shared picture: a tile or a hero. */
export const mediaBox = css`
  position: relative;
  overflow: hidden;
  contain: paint;
  background: var(--backdrop, ${color.base});

  /* Set here so the tile and the hero match while the picture travels. */
  &[data-flight-box="smartnas"] {
    --backdrop: #000000;
  }

  /* The app's green (#008a30), rising from the bottom behind the phone. */
  &[data-flight-box="smartnas"]::after {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 0;
    opacity: var(--glow, ${GLOW});
    background: radial-gradient(
        70% 16% at 50% 100%,
        rgba(110, 255, 150, 0.8),
        rgba(20, 235, 95, 0.4) 45%,
        rgba(0, 190, 70, 0) 100%
      ),
      radial-gradient(
        105% 42% at 50% 100%,
        rgba(0, 205, 72, 0.9),
        rgba(0, 170, 58, 0.52) 40%,
        rgba(0, 138, 48, 0.16) 72%,
        rgba(0, 138, 48, 0) 100%
      ),
      radial-gradient(
        150% 78% at 50% 100%,
        rgba(0, 138, 48, 0.6),
        rgba(0, 138, 48, 0.28) 45%,
        rgba(0, 138, 48, 0.08) 75%,
        rgba(0, 138, 48, 0) 100%
      );
  }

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
    z-index: -1;
    inset: var(--room);
    background: var(--backdrop, ${color.base});
  }

  &[data-flying] [data-media] {
    transform: none;
    transition: none;
    will-change: transform;
  }
`;
