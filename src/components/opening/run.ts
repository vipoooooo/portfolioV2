/** When each thing happens, in seconds since the room is dark. */
export const LONG = {
  /** The lamp warms up on an empty wall. */
  lamp: 0.6,
  /** The words and the work come one after the other from here on: see `late` in tokens.ts. */
  words: 0.3,
  /** Most of them are there, and the card falls. */
  drop: 0.95,
};
/** The card has fallen by then, whatever happens. */
const FALL = 1.4;

export type Phase = "wait" | "lamp" | "fall" | "there";
/** words: show the rest of the page. drop: let the card fall. there: it is over. */
export type News = "words" | "drop" | "there";

/** What happens when the page opens, once the room is dark: the lamp, the page, and the card that falls. */
export const makeRun = (tell: (news: News) => void) => {
  let phase: Phase = "wait";
  let clock = 0;
  let warm = 0;
  let spoken = false;

  const speak = () => {
    if (spoken) return;
    spoken = true;
    tell("words");
  };
  const drop = () => {
    if (phase === "fall" || phase === "there") return;
    phase = "fall";
    clock = 0;
    tell("drop");
  };

  return {
    get phase() {
      return phase;
    },
    /** How bright the lamp is, from 0 to 1. */
    get lamp() {
      return 1 - (1 - warm) ** 3;
    },
    /** Everything is ready. By day there is no lamp to wait for. */
    begin: (night = true) => {
      if (phase !== "wait") return;
      phase = "lamp";
      if (night) return;
      warm = 1;
      clock = LONG.words;
      speak();
    },
    /** Someone goes on already, so nothing waits any more. */
    hurry: () => {
      speak();
      drop();
    },
    /** `landed` is whether the card hangs on its cord by now. */
    step: (seconds: number, landed: boolean) => {
      if (phase === "wait" || phase === "there") return;
      clock += seconds;
      warm = Math.min(warm + seconds / LONG.lamp, 1);
      if (phase === "lamp") {
        if (clock >= LONG.words) speak();
        if (clock >= LONG.drop) drop();
      } else if (landed || clock >= FALL) {
        phase = "there";
        tell("there");
      }
    },
  };
};
export type Run = ReturnType<typeof makeRun>;
