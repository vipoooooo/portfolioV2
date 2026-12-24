/**
 * A real stone breaking, 0.44 s, with the wind taken out of it.
 * "Breaking Rock" by themightyglider, after a recording by SoundCollectah, CC0:
 * https://opengameart.org/content/breaking-rock
 */
const FILE = "/play/stone-break.wav";
/** Its samples per second. */
export const REAL_RATE = 24000;
/** A plain WAV file starts with this many bytes about itself. */
const HEADER = 44;

/** Where the pieces are that can be heard click one by one, in milliseconds. */
const CLICKS = [[92, 120], [158, 184], [230, 262], [264, 284], [317, 346], [394, 426]];
const SNAP = [11, 86];

export interface Recording {
  /** All of it: the snap and the crumbling after it. */
  whole: Float32Array;
  snap: Float32Array;
  clicks: Float32Array[];
}

/** Cuts the recording into sounds, each as loud as it can be. */
export const cut = (file: ArrayBuffer): Recording => {
  const all = Float32Array.from(new Int16Array(file, HEADER), (value) => value / 32768);
  const part = ([from, to]: number[]) => {
    const sound = all.slice((from * REAL_RATE) / 1000, (to * REAL_RATE) / 1000);
    const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
    // Begins and ends in silence, so that the cut itself is not heard.
    const [rise, fall] = [12, sound.length * 0.4];
    return sound.map((value, i) =>
      (value / peak) * Math.min(i / rise, (sound.length - 1 - i) / fall, 1)
    );
  };
  return {
    whole: part([11, (all.length / REAL_RATE) * 1000]),
    snap: part(SNAP),
    clicks: CLICKS.map(part),
  };
};

export const loadRecording = async () => {
  const answer = await fetch(FILE);
  if (!answer.ok) throw new Error("The recording is missing");
  return cut(await answer.arrayBuffer());
};
