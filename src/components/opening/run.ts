/** How long each part takes, in seconds. */
export const LONG = {
  /** The lamp warms up on an empty wall. */
  lamp: 0.6,
  /** The card is there, close by. */
  look: 0.55,
  /** The camera goes back until all of it is seen. */
  back: 1.35,
  /** The same for someone who does not want to wait. */
  hurry: 0.55,
};
/** The card has fallen by then, whatever happens. */
const FALL = 1.4;
/** The words come while the camera still moves, at this part of its way. */
const WORDS = 0.45;

export type Phase = "wait" | "lamp" | "fall" | "look" | "back" | "there";
/** drop: let the card fall. words: show the rest of the page. there: it is over. */
export type News = "drop" | "words" | "there";

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/**
 * What happens when the page opens, once the room is dark: the lamp, the card
 * that falls, a look at it from close by, and the way back.
 */
export const makeRun = (tell: (news: News) => void) => {
  let phase: Phase = "wait";
  let clock = 0;
  let warm = 0;
  let way = 0;
  let quick = false;
  let [dropped, spoken] = [false, false];

  const go = (next: Phase) => {
    phase = next;
    clock = 0;
  };
  const drop = () => {
    if (dropped) return;
    dropped = true;
    tell("drop");
  };
  const speak = () => {
    if (spoken) return;
    spoken = true;
    tell("words");
  };

  return {
    get phase() {
      return phase;
    },
    /** How close the camera is: 1 is close by, 0 is where it stays. */
    get close() {
      return phase === "there" ? 0 : 1 - ease(way);
    },
    /** How bright the lamp is, from 0 to 1. */
    get lamp() {
      return 1 - (1 - warm) ** 3;
    },
    /** Everything is ready. By day there is no lamp to wait for. */
    begin: (night = true) => {
      if (phase !== "wait") return;
      if (!night) warm = 1;
      go(night ? "lamp" : "fall");
      if (!night) drop();
    },
    /** Someone goes on already. Nothing is cut off, it only gets there sooner. */
    hurry: () => {
      if (phase === "there" || quick) return;
      quick = true;
      speak();
      drop();
      if (phase !== "back") go("back");
    },
    /** `landed` is whether the card hangs on its cord by now. */
    step: (seconds: number, landed: boolean) => {
      if (phase === "wait" || phase === "there") return;
      clock += seconds;
      warm = Math.min(warm + seconds / LONG.lamp, 1);
      if (phase === "lamp" && clock >= LONG.lamp) {
        go("fall");
        drop();
      } else if (phase === "fall" && (landed || clock >= FALL)) go("look");
      else if (phase === "look" && clock >= LONG.look) go("back");
      else if (phase === "back") {
        way = Math.min(way + seconds / (quick ? LONG.hurry : LONG.back), 1);
        if (way >= WORDS) speak();
        if (way < 1) return;
        go("there");
        tell("there");
      }
    },
  };
};
export type Run = ReturnType<typeof makeRun>;
