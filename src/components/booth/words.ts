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
  /** The mouse is over the big button. */
  over?: boolean;
  /** A strip is in someone's hand, maybe over the trash. */
  carried?: "hand" | "over" | null;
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

/** What stands on the glass while there is nobody to see in it. */
export interface Note {
  title: string;
  lines: string[];
  /** Whether the camera is crossed out. */
  off: boolean;
}
export const NOTES: Record<Trouble | "asking", Note> = {
  asking: { title: "Waiting for your camera", lines: ["Allow it in your browser.", "Only you see the photos."], off: false },
  refused: { title: "Your camera is blocked", lines: ["Allow it in your browser,", "then press the button again."], off: true },
  none: { title: "I can’t find a camera", lines: ["Plug one in,", "then press the button again."], off: true },
  busy: { title: "Your camera is busy", lines: ["Close the other app that uses it,", "then press the button again."], off: true },
};

/** What the booth says, for every moment. */
export const wordsFor = ({ phase, taken, trouble, saved, strips, stop, over = false, carried = null }: Moment): Words => {
  if (carried === "over") return { sign: ["Let go to throw it away"], spoken: "" };
  if (carried === "hand") return { sign: ["Drop it in the trash"], spoken: "" };
  if (phase === "asking")
    return { sign: ["Allow the camera", "Only you see the photos"], spoken: "Allow the camera. Your photos stay on your device." };
  if (phase === "ready")
    return {
      sign: ["Press again to start", "Pick a film on the dial"],
      spoken: `The camera is on. Turn the dial for a film, then press the button again for ${SHOTS} photos.`,
    };
  if (phase === "posing") {
    const count = taken ? `${taken} of ${SHOTS} photos taken` : "Get ready to smile";
    // Only whoever reaches for the button wants to know that it stops.
    return { sign: [over ? "Click again to stop" : count], spoken: `${count}.` };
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
    return { sign: [many ? "Saved to downloads" : "It’s in your downloads", more], spoken: `Saved to your downloads. ${more}.` };
  // Phones have no dial at the tray, and there a strip is tapped. With a mouse it is dragged.
  const film = stop === 1 ? [] : ["Try another film"];
  if (saved === "shared") return { sign: [more, ...film], spoken: `Done. ${more}.` };
  const other = stop === 1 ? (many ? ["Tap one to choose"] : []) : ["Drag one to the trash"];
  if (many)
    return { sign: ["Save all your strips", ...other, more], spoken: `There you are: ${strips} strips. Save keeps all of them.` };
  return { sign: ["Save your strip", ...film, more], spoken: `There you are. Save the strip${film.length ? ", or turn the dial for another film" : ""}.` };
};
