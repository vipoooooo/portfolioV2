import type { Trouble } from "./camera";
import { SHOTS } from "./parts";
import type { Saved } from "./save";
import type { Phase } from "./session";

export interface Words {
  title: string;
  text: string;
}

const PHASES: Record<Exclude<Phase, "posing">, Words> = {
  // The machine itself says what to do.
  idle: { title: "", text: "" },
  asking: { title: "Say yes to the camera", text: "Your photos stay on your device." },
  printing: { title: "Printing", text: "Four seconds. The camera is already off." },
  done: { title: "There you are", text: "Tap the strip to save it. It is only on your device." },
};
/** Why there is no camera, for both booths. */
export const TROUBLES: Record<Trouble, Words> = {
  refused: { title: "Your browser said no", text: "Allow the camera, then try again." },
  none: { title: "I can’t find a camera", text: "Plug one in, then try again." },
  busy: { title: "Your camera is busy", text: "Close the other app, then try again." },
};

/** What the booth says, for every moment. */
export const wordsFor = (phase: Phase, taken: number, trouble: Trouble | null, saved: Saved | null): Words => {
  if (phase === "posing")
    return { title: `Photo ${Math.min(taken + 1, SHOTS)} of ${SHOTS}`, text: "Look into the glass." };
  if (phase === "idle" && trouble) return TROUBLES[trouble];
  if (phase === "done" && saved === "saved") return { title: "It’s in your downloads", text: "Same time tomorrow?" };
  return PHASES[phase];
};
