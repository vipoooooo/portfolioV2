import { css } from "@emotion/react";
import {
  atNight,
  color,
  lampLight,
  spotlit,
  vignette,
} from "../../theme/tokens";

/** Base look of a box holding a project's shared picture: a tile or a hero. */
export const mediaBox = css`
  position: relative;
  overflow: hidden;
  contain: paint;
  background: ${color.base};

  /* The lamp of the rooms on Play, behind whatever is on show. Set here so the
     tile and the hero match while the picture travels. */
  &::after {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 0;
    ${spotlit}
  }

  ${atNight} {
    --glow: 1;
  }

  /* A photograph fills its whole box, so there the lamp is in front of it. */
  &[data-flight-box="eccc-website"]::after {
    z-index: 1;
    pointer-events: none;
    background: ${vignette};
  }

  ${atNight} [data-media] {
    filter: ${lampLight("var(--light, 0.92)")};
  }

  /* The devices are as dark as the room and hide the middle of the light, so
     it is wider here, and none of it is taken from their screens. */
  &[data-flight-box="filelog"] {
    --pool: 84% 100%;
    --light: 1.1;
  }

  /* Dark devices are lost in a bright circle, so here the lamp is turned low. */
  ${atNight}:is([data-flight-box="smartnas"], [data-flight-box="filelog"]) {
    --glow: 0.22;
  }

  /* What the lamp casts beside the devices. */
  ${atNight}[data-flight-box="filelog"] [data-media] {
    filter: ${lampLight("var(--light, 0.92)")}
      drop-shadow(-14px 16px 14px rgba(12, 9, 5, 0.5));
  }

  ${atNight} [data-media="phone"] {
    box-shadow: -22px 22px 34px rgba(12, 9, 5, 0.55);
  }

  [data-media="picture"] {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Cut out of their background: --pad is the space at the left, the top
     and the right, and the bottom is cut off by the box. */
  [data-media="devices"] {
    position: absolute;
    left: var(--pad);
    top: var(--pad);
    width: calc(100% - 2 * var(--pad));
    max-width: none;
    height: auto;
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
    background: ${color.base};
  }

  &[data-flying] [data-media] {
    transform: none;
    transition: none;
    will-change: transform;
  }
`;
