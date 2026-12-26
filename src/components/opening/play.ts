import { isNight } from "../../theme/night";
import { isClosed, lightsOut, openCurtain, whenSeen, whenTouched } from "./curtain";

/** How long the page is blank, and how long it is dark before the lamp goes on, in milliseconds. */
export const BLANK = 400;
export const FADE = 300;

const sleep = (long: number) => new Promise<void>((done) => setTimeout(done, long));

/**
 * The order of things on a first visit: a blank page, the light goes out, and
 * then the lamp goes on and the page comes, one thing after the other: see
 * `Lamp` and `late`. Any touch gets there at once. `onDark` is called when the
 * light goes out. Returns a way to stop, for when the page is left before the end.
 */
export const playOpening = (onDark = () => {}) => {
  let gone = false;
  const dark = () => {
    if (gone || isNight()) return;
    lightsOut();
    if (isNight()) onDark();
  };
  const open = () => {
    if (!gone) openCurtain();
  };
  const stopWaiting = whenTouched(() => {
    dark();
    open();
  });
  void whenSeen()
    .then(() => sleep(BLANK))
    .then(dark)
    .then(() => sleep(FADE))
    .then(open);

  return () => {
    gone = true;
    stopWaiting();
    if (!isClosed()) return;
    lightsOut();
    openCurtain();
  };
};
