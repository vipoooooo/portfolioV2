import React from "react";
import styled from "@emotion/styled";
import { atNight } from "../../theme/tokens";
import { makeClick } from "../switch/sound";
import { isClosed } from "./curtain";
import { playOpening } from "./play";

/** The switch sounds this much louder than under a finger: it is all there is. */
const CLICK = 2.2;

/**
 * The light of a lamp on the wall behind the first screen, as wide as the
 * window. It fades out by itself on every side, so it has no edge anywhere.
 */
const Pool = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 150svh;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    ellipse 62% 50% at 56% 34%,
    #75634e,
    #6a5a47 24%,
    #51453700 100%
  );
  transition: opacity 0.35s ease;

  ${atNight} {
    opacity: 1;
    transition: opacity 0.6s ease;
  }

  html[data-opening] & {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    ${atNight} {
      transition: none;
    }
  }
`;

/** The lamp at the top of the home page. It also plays the opening, on a first visit. */
const Lamp: React.FC = () => {
  React.useEffect(() => {
    if (!isClosed()) return;
    // Heard where the browser allows sound without a press, and else not at all.
    const click = makeClick();
    click.unlock();
    const stop = playOpening(() => click.runs && click.play("down", CLICK));
    return () => {
      stop();
      click.stop();
    };
  }, []);

  return <Pool aria-hidden="true" data-lamp="" />;
};

export default Lamp;
