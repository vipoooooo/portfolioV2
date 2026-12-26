import type { Trouble } from "./camera";
import { SHOTS } from "./parts";
import type { Saved } from "./save";
import type { Phase } from "./session";

interface Moment {
  phase: Phase;
  taken: number;
  trouble: Trouble | null;
  saved: Saved | null;
}

interface Words {
  /** On the sign, one after the other: first what to do now. Each has to fit on it. */
  sign: string[];
  /** Read aloud by screen readers. */
  spoken: string;
}

/** Why there is no camera, and what helps. */
const TROUBLES: Record<Trouble, Words> = {
  refused: {
    sign: ["Your browser said no", "Allow the camera", "Then press again"],
    spoken: "Your browser said no. Allow the camera, then press the button again.",
  },
  none: {
    sign: ["I can’t find a camera", "Plug one in", "Then press again"],
    spoken: "I can’t find a camera. Plug one in, then press the button again.",
  },
  busy: {
    sign: ["Your camera is busy", "Close the other app", "Then press again"],
    spoken: "Your camera is busy. Close the other app, then press the button again.",
  },
};

/** What the booth says, for every moment. */
export const wordsFor = ({ phase, taken, trouble, saved }: Moment): Words => {
  if (phase === "asking")
    return { sign: ["Allow the camera", "Only you see the photos"], spoken: "Allow the camera. Your photos stay on your device." };
  if (phase === "ready")
    return {
      sign: ["Pick a film on the dial", `Press for ${SHOTS} photos`],
      spoken: `The camera is on. Turn the dial for a film, then press the button for ${SHOTS} photos.`,
    };
  if (phase === "posing") {
    const photo = `Photo ${Math.min(taken + 1, SHOTS)} of ${SHOTS}.`;
    return { sign: [`${photo} Smile!`], spoken: `${photo} Look into the glass.` };
  }
  if (phase === "printing")
    return { sign: ["Printing your photos", "The camera is off"], spoken: "Printing. Four seconds. The camera is already off." };
  if (phase === "done" && saved === "saved")
    return { sign: ["It’s in your downloads", `Press for ${SHOTS} more`], spoken: `It’s in your downloads. Press the button for ${SHOTS} more.` };
  if (phase === "done" && saved === "shared")
    return { sign: [`Press for ${SHOTS} more`, "Try another film"], spoken: `Done. Press the button for ${SHOTS} more.` };
  if (phase === "done")
    return { sign: ["Save your strip", "Try another film", `Press for ${SHOTS} more`], spoken: "There you are. Save the strip, or turn the dial for another film." };
  if (trouble) return TROUBLES[trouble];
  return { sign: ["Press the big button", `Get ${SHOTS} photos`], spoken: "" };
};
