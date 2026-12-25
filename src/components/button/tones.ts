import type { SoundName } from "./design";

/** A wave that slides from one pitch to another while it fades. */
export type Tone = [type: OscillatorType, from: number, to: number, loud: number, long: number];

/** What a press sounds like, in the machine and in the code to take home. */
export const TONES: Record<SoundName, Tone[]> = {
  click: [["square", 2100, 1500, 0.06, 0.018], ["triangle", 420, 180, 0.3, 0.035]],
  pop: [["sine", 320, 980, 0.4, 0.09]],
  wood: [["sine", 780, 690, 0.42, 0.075], ["sine", 1960, 1880, 0.12, 0.03]],
  chime: [["sine", 1318, 1318, 0.2, 0.9], ["sine", 1976, 1976, 0.12, 0.7], ["sine", 3951, 3951, 0.04, 0.35]],
};
