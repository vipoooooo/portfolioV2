import type { Trouble } from "../booth/camera";
import type { Saved } from "../booth/save";
import { TROUBLES, type Words } from "../booth/words";
import type { Phase } from "./run";

const QUIET: Words = { title: "", text: "" };

/** What is said below the cabin. Most of it is on its own screens. */
export const wordsFor = (phase: Phase, trouble: Trouble | null, saved: Saved | null): Words => {
  if (phase === "idle" && trouble) return TROUBLES[trouble];
  if (phase !== "done") return QUIET;
  return saved === "saved"
    ? { title: "It’s in your downloads", text: "Bring a friend next time." }
    : { title: "There you are", text: "Tap the print to save it. It is only on your device." };
};

/** What the screens say, for those who do not see them. */
export const spokenFor = (phase: Phase, taken: number): string =>
  ({
    idle: "",
    asking: "Say yes to the camera. Your photos stay on your device.",
    posing: `Photo ${Math.min(taken + 1, 6)} of 6. Look into the camera.`,
    picking: "Pick your four best photos, then press Next.",
    styling: "Choose a shape, a frame, a film and stickers, then press Print.",
    printing: "Printing. The camera is already off.",
    done: "",
  })[phase];
