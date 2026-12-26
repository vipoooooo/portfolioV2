import type { Trouble } from "./camera";
import { FILMS } from "./films";
import { SHOTS } from "./parts";
import type { Saved } from "./save";
import type { Phase } from "./session";

/** Whether the link was copied, or could not be. */
export type Copied = "yes" | "no" | null;

interface Moment {
  phase: Phase;
  taken: number;
  trouble: Trouble | null;
  saved: Saved | null;
  copied: Copied;
  film: number;
  /** Where the link leads. */
  link: string;
}

interface Words {
  /** On the sign, one after the other. Each has to fit on it. */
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
export const wordsFor = ({ phase, taken, trouble, saved, copied, film, link }: Moment): Words => {
  if (copied === "yes") return { sign: ["Link copied"], spoken: "Link copied." };
  if (copied === "no") return { sign: [link], spoken: `The link could not be copied. It is ${link}` };
  if (phase === "asking")
    return { sign: ["Say yes to the camera", "Only you see the photos"], spoken: "Say yes to the camera. Your photos stay on your device." };
  if (phase === "ready")
    return {
      sign: ["Turn the dial", "Then press the button"],
      spoken: `The camera is on. Turn the dial for a film, then press the button for ${SHOTS} photos.`,
    };
  if (phase === "posing")
    return { sign: ["Look into the glass"], spoken: `Photo ${Math.min(taken + 1, SHOTS)} of ${SHOTS}. Look into the glass.` };
  if (phase === "printing")
    return { sign: ["Printing", "The camera is off"], spoken: "Printing. Four seconds. The camera is already off." };
  if (phase === "done" && saved === "saved")
    return { sign: ["It’s in your downloads", "Same time tomorrow?"], spoken: "It’s in your downloads. Same time tomorrow?" };
  if (phase === "done")
    return { sign: [FILMS[film].text, "Try another film"], spoken: "There you are. Save the strip, or turn the dial for another film." };
  if (trouble) return TROUBLES[trouble];
  return { sign: [FILMS[film].text, "Press to see yourself"], spoken: "" };
};
