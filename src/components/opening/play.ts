import { isClosed, lightsOut, openCurtain, whenSeen, whenTouched } from "./curtain";
import { isNight } from "../../theme/night";
import type { Opening } from "./scene";

/** How long the page is blank, and how long the light takes to go, in milliseconds. */
export const BLANK = 400;
export const FADE = 300;
/** On a slow connection the page does not wait longer than this for the card. */
export const PATIENCE = 700;

const sleep = (long: number) => new Promise<void>((done) => setTimeout(done, long));

/**
 * The order of things on a first visit: a blank page, the light goes out, and
 * then the scene plays, or the page comes without it. Any touch gets there at once. `load` brings the scene,
 * `onDark` is called when the light goes out, and `onBegin` when the scene plays.
 */
export const playOpening = (load: () => Promise<Opening | null>, onDark = () => {}, onBegin = () => {}) => {
  let gone = false;
  let touched = false;
  let scene: Opening | null = null;
  let begun = false;

  const dark = () => {
    if (gone || isNight()) return;
    lightsOut();
    if (isNight()) onDark();
  };
  const stopWaiting = whenTouched(() => {
    touched = true;
    dark();
    openCurtain();
    if (begun) scene?.hurry();
  });

  const off = whenSeen()
    .then(() => sleep(BLANK))
    .then(dark)
    .then(() => sleep(FADE));
  // The card may come later: it falls once it is there.
  void off.then(() => sleep(PATIENCE)).then(() => {
    if (!gone && !begun) openCurtain();
  });

  const played = load()
    .then(async (made) => {
      scene = made;
      if (!made) return;
      await Promise.all([made.ready, touched ? null : off]);
      if (gone) return;
      begun = true;
      onBegin();
      made.begin();
      if (touched) made.hurry();
    })
    .catch((error) => {
      // Without WebGL or a connection the words are the opening.
      void off.then(() => !gone && openCurtain());
      throw error;
    });

  return {
    played,
    /** The page is left, maybe before the end. */
    stop: () => {
      gone = true;
      stopWaiting();
      if (!isClosed()) return;
      lightsOut();
      openCurtain();
    },
  };
};
