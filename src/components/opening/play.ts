import { isNight, onNight, wantsDay } from "../../theme/night";
import { PICTURE, theLever } from "../switch/lever";
import { isClosed, lightsOut, openCurtain, whenSeen, whenTouched } from "./curtain";

/**
 * How long the name and the switch are alone, how long the switch is pressed
 * before it goes over, and how long it is dark before the page comes, in
 * milliseconds.
 */
export const ALONE = 650;
export const PRESS = 200;
export const FADE = 350;
/** Nobody waits longer than this for the picture of the switch. */
const MOST = 1500;

const sleep = (long: number) => new Promise<void>((done) => setTimeout(done, long));

/** Without its picture nobody would see the switch go over. */
const switchIsThere = () => {
  const picture = new Image();
  picture.src = PICTURE;
  return Promise.race([picture.decode?.().catch(() => {}), sleep(MOST)]);
};

/**
 * The order of things on a first visit: only the name and the switch beside it,
 * the switch goes over and with it the light, and then the rest of the page
 * comes, one thing after the other: see `late`. So everyone has seen what the
 * switch does. Any touch gets there at once. `onDark` is called when the light
 * goes out. Returns a way to stop, for when the page is left before the end.
 */
export const playOpening = (onDark = () => {}) => {
  let gone = false;
  const stopListening = onNight(() => isNight() && onDark());
  const open = () => {
    if (gone) return;
    gone = true;
    lightsOut();
    stopListening();
    stopWaiting();
    openCurtain();
  };
  /** Someone who wants the light on keeps it, and the switch stays up. */
  const hand = (move: "press" | "flip") => {
    if (!gone && !isNight() && !wantsDay()) theLever()?.[move]();
  };
  const stopWaiting = whenTouched(open);
  void whenSeen()
    .then(switchIsThere)
    .then(() => sleep(ALONE))
    .then(() => hand("press"))
    .then(() => sleep(PRESS))
    .then(() => hand("flip"))
    .then(() => sleep(FADE))
    .then(open);

  return () => {
    if (isClosed()) open();
  };
};
