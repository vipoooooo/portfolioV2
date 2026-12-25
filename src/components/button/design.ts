/** What someone has made of the button so far. */
export interface Design {
  /** From square, 0, to a full pill, 1. */
  round: number;
  /** How far it springs past its place, from 0 to `MOST_BOUNCE`. */
  bounce: number;
  /** Its height in pixels. */
  size: number;
  /** Which of `COLOURS`. */
  colour: number;
  sound: SoundName;
}

export const SOUNDS = ["click", "pop", "wood", "chime"] as const;
export type SoundName = (typeof SOUNDS)[number];

/** In the order they stand around the knob. */
export const COLOURS = [
  { name: "Coral", hex: "#f0564f" },
  { name: "Orange", hex: "#f98a1d" },
  { name: "Yellow", hex: "#ffc91f" },
  { name: "Lime", hex: "#a3d62b" },
  { name: "Green", hex: "#22a652" },
  { name: "Teal", hex: "#12a3a0" },
  { name: "Blue", hex: "#2d7ff2" },
  { name: "Indigo", hex: "#5450e0" },
  { name: "Purple", hex: "#9b4fe3" },
  { name: "Pink", hex: "#f25fa6" },
  { name: "Black", hex: "#1b1b1d" },
];

export const MOST_BOUNCE = 0.8;
export const SIZES = [36, 64];

export const KNOBS = ["round", "bounce", "size", "colour"] as const;
export type KnobName = (typeof KNOBS)[number];

/** From where to where each knob goes, and how fine its steps are. */
export const RANGES: Record<KnobName, { from: number; to: number; step: number }> = {
  round: { from: 0, to: 1, step: 0.01 },
  bounce: { from: 0, to: MOST_BOUNCE, step: 0.01 },
  size: { from: SIZES[0], to: SIZES[1], step: 1 },
  colour: { from: 0, to: COLOURS.length - 1, step: 1 },
};

/** The one that lies in the machine at first. */
export const FIRST: Design = { round: 1, bounce: 0.6, size: 52, colour: 0, sound: "pop" };

export const TITLES = { round: "Round", bounce: "Bounce", size: "Size", colour: "Colour", sound: "Sound" };
export type Setting = keyof typeof TITLES;
export const SETTINGS = Object.keys(TITLES) as Setting[];

export const titleOf = (sound: SoundName) => sound[0].toUpperCase() + sound.slice(1);

/** What a setting stands at, in words. */
export const nameOf = (design: Design, setting: Setting) => {
  if (setting === "bounce") return design.bounce.toFixed(2);
  if (setting === "size") return `${design.size} px`;
  if (setting === "colour") return COLOURS[design.colour].name;
  if (setting === "sound") return titleOf(design.sound);
  if (design.round === 0) return "None";
  return design.round === 1 ? "Full" : `${Math.round(design.round * 100)}%`;
};

/** How far a knob is turned, from 0 to 1. */
export const partOf = (design: Design, knob: KnobName) => {
  const { from, to } = RANGES[knob];
  return (design[knob] - from) / (to - from);
};

/** What a knob stands for when it is turned that far. */
export const valueAt = (knob: KnobName, part: number) => {
  const { from, to, step } = RANGES[knob];
  const value = from + (to - from) * Math.min(Math.max(part, 0), 1);
  return Number((Math.round(value / step) * step).toFixed(2));
};

/** There are ten steps between the eleven marks around each knob. */
export const MARKS = 11;
/** Which mark a knob is nearest to. */
export const stepOf = (design: Design, knob: KnobName) => Math.round(partOf(design, knob) * (MARKS - 1));

/** Its measures in pixels, as they go into the code. */
export const boxOf = ({ round, size }: Design) => ({
  height: size,
  radius: Math.round((round * size) / 2),
  /** Room left and right of the words. */
  aside: Math.round(size * 0.5),
  words: Math.round(size * 0.35),
});

const lightOf = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const part = parseInt(hex.slice(i, i + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const [DARK_INK, LIGHT_INK] = ["#1b1b1d", "#ffffff"];
/** White words, until the colour gets too light for them. */
export const inkOn = (hex: string) => (1.05 / (lightOf(hex) + 0.05) > 3.2 ? LIGHT_INK : DARK_INK);
