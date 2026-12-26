import type { Trouble } from "./camera";
import { SHOTS } from "./parts";
import type { Saved } from "./save";
import type { Phase } from "./session";
import { HOLDS } from "./stack";

interface Moment {
  phase: Phase;
  taken: number;
  trouble: Trouble | null;
  saved: Saved | null;
  /** How many strips are in the tray. */
  strips: number;
  /** On phones: what is seen, the camera, 0, or the tray, 1. Large screens show both. */
  stop: 0 | 1 | null;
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
export const wordsFor = ({ phase, taken, trouble, saved, strips, stop }: Moment): Words => {
  if (phase === "asking")
    return { sign: ["Allow the camera", "Only you see the photos"], spoken: "Allow the camera. Your photos stay on your device." };
  if (phase === "ready")
    return {
      sign: ["Pick a film on the dial", `Press for ${SHOTS} photos`],
      spoken: `The camera is on. Turn the dial for a film, then press the button for ${SHOTS} photos.`,
    };
  if (phase === "posing") {
    const photo = `Photo ${Math.min(taken + 1, SHOTS)} of ${SHOTS}.`;
    return { sign: [`${photo} Smile!`, "Press again to stop"], spoken: `${photo} Look into the glass.` };
  }
  if (phase === "printing")
    return { sign: ["Printing your photos", "The camera is off"], spoken: "Printing. Four seconds. The camera is already off." };
  if (trouble && stop !== 1) return TROUBLES[trouble];
  if (!strips) {
    // Someone went to see where the photos arrive.
    if (stop === 1) return { sign: ["Your photos land here", "Drag down to start"], spoken: "Nothing here yet. The photos arrive in this tray." };
    return { sign: ["Press the big button", `Get ${SHOTS} photos`], spoken: "" };
  }
  const many = strips > 1;
  const more = stop === 1 ? `Drag down for ${SHOTS} more` : `Press for ${SHOTS} more`;
  const full = strips === HOLDS ? ["The oldest strip goes"] : [];
  if (stop === 0)
    return { sign: [more, ...full, `Drag up for your strip${many ? "s" : ""}`], spoken: `Press the button for ${SHOTS} more.` };
  if (saved === "saved")
    return { sign: [many ? "Saved to downloads" : "It’s in your downloads", more], spoken: `It’s in your downloads. ${more}.` };
  // At the tray of a phone there is no dial.
  const film = stop === 1 ? [] : ["Try another film"];
  if (saved === "shared") return { sign: [more, ...film], spoken: `Done. ${more}.` };
  if (many)
    return { sign: ["Tap your strips to save", more], spoken: `There you are: ${strips} strips. Choose which ones to save.` };
  return { sign: ["Save your strip", ...film, more], spoken: `There you are. Save the strip${film.length ? ", or turn the dial for another film" : ""}.` };
};
