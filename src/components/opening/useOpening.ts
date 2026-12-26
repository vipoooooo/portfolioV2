import React from "react";
import { makeClick } from "../switch/sound";
import { isClosed } from "./curtain";
import { playOpening } from "./play";

/** The switch sounds this much louder than under a finger: it is all there is. */
const CLICK = 2.2;

/** Plays the opening of the home page, on a first visit. */
export const useOpening = () =>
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
