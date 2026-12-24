/** Samples per second of everything made here. */
export const RATE = 44100;

type Random = () => number;

const between = (random: Random, low: number, high: number) =>
  low + random() * (high - low);

/** As loud as it gets without distortion, and silent at the end. */
const finish = (sound: Float32Array) => {
  const fade = Math.min(400, sound.length);
  for (let i = 0; i < fade; i++) sound[sound.length - 1 - i] *= i / fade;
  const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
  return sound.map((value) => value / peak);
};

/** Adds one tone that starts at once and dies away within milliseconds. */
const ring = (
  into: Float32Array,
  from: number,
  { pitch, loud, seconds }: { pitch: number; loud: number; seconds: number }
) => {
  // A resonator: two multiplications a sample instead of a sine.
  const fall = Math.exp(-1 / (seconds * RATE));
  const turn = 2 * fall * Math.cos((2 * Math.PI * pitch) / RATE);
  let before = 0;
  let now = loud * Math.sin((2 * Math.PI * pitch) / RATE);
  const until = Math.min(into.length, from + Math.ceil(seconds * RATE * 7));
  for (let i = from; i < until; i++) {
    into[i] += now;
    [before, now] = [now, turn * now - fall * fall * before];
  }
};

/** A grain of stone gives way: a tiny, dry tick. */
const grain = (into: Float32Array, at: number, loud: number, random: Random) => {
  for (let i = 0; i < 2; i++)
    ring(into, at, {
      pitch: 700 * 8.5 ** random(),
      loud: loud * (random() < 0.5 ? -1 : 1),
      seconds: between(random, 0.0004, 0.0022),
    });
};

/** Most grains are faint and a few are loud, as when real stone breaks. */
const loudness = (random: Random) => Math.min(0.05 / (random() + 0.02) ** 0.8, 1);

/**
 * A lump of stone is struck. Size runs from 0, a pebble, to 1, the whole bust;
 * hard from 0, a touch, to 1, a hammer blow.
 *
 * Stone has no note of its own. It rings in dozens of tones at once that do not
 * fit together, and it swallows them within hundredths of a second.
 */
export const knock = (size: number, hard: number, random: Random = Math.random) => {
  const sound = new Float32Array(Math.round(RATE * (0.12 + 0.12 * size)));
  const lowest = 2300 * (430 / 2300) ** size;
  // A hard, short contact also wakes the high tones.
  const reach = 1900 + 6200 * hard + 1200 * (1 - size);
  for (let i = 0; i < 44; i++) {
    const pitch = lowest * (1 + (i + between(random, -0.45, 0.45)) * 0.36);
    if (pitch < 200 || pitch > 13000) continue;
    ring(sound, 0, {
      pitch,
      loud: between(random, 0.35, 1) * Math.exp(-((pitch / reach) ** 1.4)) * (random() < 0.5 ? -1 : 1),
      seconds: Math.min(between(random, 15, 30) / (Math.PI * pitch), 0.016),
    });
  }
  // The surface is crushed where it was hit, and crumbs come off.
  for (let i = 0; i < 34; i++)
    grain(sound, Math.floor(RATE * 0.0012 * random()), 0.55 * hard * random(), random);
  const crumbs = Math.round(70 * hard * (0.4 + size));
  for (let i = 0; i < crumbs; i++) {
    const at = -Math.log(1 - random() * 0.98) * 0.022;
    grain(sound, Math.floor(RATE * at), 0.5 * hard * loudness(random) * Math.exp(-at / 0.05), random);
  }
  return finish(sound);
};

/** Stone splits: one snap that tears on, crackling. */
export const crackle = (seconds: number, random: Random = Math.random) => {
  const sound = new Float32Array(Math.round(RATE * (seconds + 0.08)));
  knock(0.55, 1, random).forEach((value, i) => {
    if (i < sound.length) sound[i] += value * 0.8;
  });
  for (let i = 0; i < 900 * seconds; i++) {
    const t = random() ** 1.7;
    grain(sound, Math.floor(RATE * seconds * t), loudness(random) * (1 - t) ** 1.2, random);
  }
  // A few larger pieces snap off along the way.
  for (let i = 0; i < 4; i++) {
    const from = Math.floor(RATE * seconds * random() * 0.8);
    const loud = between(random, 0.2, 0.5);
    knock(between(random, 0.15, 0.5), 1, random).forEach((value, k) => {
      if (from + k < sound.length) sound[from + k] += value * loud;
    });
  }
  return finish(sound);
};

/** Two rough faces slide over each other: they catch and slip, all the time. */
export const grind = (seconds: number, random: Random = Math.random) => {
  const sound = new Float32Array(Math.round(RATE * (seconds + 0.03)));
  let push = 0.6;
  for (let at = 0; at < seconds; at += -Math.log(1 - random() * 0.999) / 950) {
    push = Math.min(Math.max(push + between(random, -0.09, 0.09), 0.2), 1);
    const loud = loudness(random) * push * Math.sin((Math.PI * at) / seconds) ** 0.6;
    const from = Math.floor(RATE * at);
    grain(sound, from, loud, random);
    // The stone behind it hums along a little, too rough to be a note.
    ring(sound, from, {
      pitch: between(random, 380, 1300), loud: loud * 0.8, seconds: 0.0025,
    });
  }
  return finish(sound);
};
