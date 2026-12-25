import type { Trouble } from "../booth/camera";
import type { Saved } from "../booth/save";

/**
 * hang: it hangs on the wall. edit: someone works on it. asking: the browser
 * asks about the camera. posing: they see themselves on the card. counting:
 * three, two, one. cutting: the photo is being cut out.
 */
export type Phase = "hang" | "edit" | "asking" | "posing" | "counting" | "cutting";

export interface Moment {
  phase: Phase;
  /** Viphou's card hangs there, and not that of a visitor. */
  host: boolean;
  name: string;
  count: number;
  trouble: Trouble | null;
  saved: Saved | null;
}

const TROUBLES: Record<Trouble, string> = {
  refused: "No camera, no problem. Choose a picture instead.",
  none: "I can’t find a camera. Choose a picture instead.",
  busy: "Your camera is busy. Choose a picture instead.",
};

/** A name as it is said, not as it is printed: ANN LEE becomes Ann. */
export const callName = (name: string) => {
  const [first = ""] = name.trim().split(/\s+/);
  return first.charAt(0).toLocaleUpperCase() + first.slice(1).toLocaleLowerCase();
};

/** What is on the wall behind the card, for every moment. */
export const wordsFor = ({ phase, host, name, count, trouble, saved }: Moment): { title: string; text: string } => {
  const title = `Hello, ${callName(name) || "you"}`;
  if (phase === "counting") return { title: String(count), text: "Look into the camera." };
  if (phase === "asking") return { title, text: "Say yes to the camera. Your photo stays on your device." };
  if (phase === "posing") return { title, text: "Fit your head in the shape, then take the photo." };
  if (phase === "cutting") return { title, text: "Cutting you out, one moment." };
  if (phase === "edit")
    return { title, text: trouble ? TROUBLES[trouble] : "Type your name, tap the photo, and sign on the line." };
  if (host) return { title: "Hello, you", text: "This is my card. Pull it, let go. Tap it to make your own." };
  if (saved === "saved") return { title, text: "Your card is in your downloads. See you around." };
  return { title, text: "Your card is only on your device. Save it to keep it." };
};
