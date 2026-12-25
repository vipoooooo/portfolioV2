import { restSound, takeSound } from "../shared/pageSound";

const RATE = 24000;
export type Noise = "knock" | "grab" | "reel" | "count" | "shoot" | "write";
const LOUDNESS: Record<Noise, number> = { knock: 0.5, grab: 0.16, reel: 0.12, count: 0.09, shoot: 0.3, write: 0.05 };

const make = (long: number, at: (t: number, noise: number) => number) =>
  Float32Array.from({ length: Math.round(RATE * long) }, (_, i) => {
    const t = i / RATE;
    return at(t, Math.random() * 2 - 1) * Math.min(i / 12, 1) * Math.min((long - t) * 60, 1);
  });
const ring = (t: number, tone: number, fall: number) => (t < 0 ? 0 : Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / fall));
const burst = (t: number, fall: number) => (t < 0 ? 0 : Math.exp(-t / fall));
/** Takes the sharpness out of noise. The less, the duller. */
const dull = (much: number) => {
  let last = 0;
  return (noise: number) => (last += (noise - last) * much);
};

const RECIPES: Record<Noise, () => Float32Array> = {
  // A thin plastic card on plaster: a flat slap, with the stud after it.
  knock: () => {
    const soft = dull(0.42);
    return make(0.2, (t, noise) =>
      soft(noise) * burst(t, 0.009) * 1.1 + ring(t, 310, 0.018) * 0.5 + ring(t, 905, 0.012) * 0.24
      + ring(t - 0.021, 3350, 0.022) * 0.07 + ring(t - 0.021, 4700, 0.014) * 0.05);
  },
  // Steel and clear plastic between two fingers.
  grab: () => {
    const soft = dull(0.7);
    return make(0.12, (t, noise) =>
      soft(noise) * (burst(t, 0.004) + 0.5 * burst(t - 0.034, 0.005)) + ring(t, 2650, 0.014) * 0.2 + ring(t - 0.034, 3900, 0.02) * 0.14);
  },
  // The reel winds up its cord: small teeth, first quick and then slower.
  reel: () => {
    const soft = dull(0.5);
    return make(0.55, (t, noise) => {
      const turned = 62 * t - 44 * t * t;
      const tooth = turned % 1;
      return soft(noise) * Math.exp(-tooth * 9) * 0.8 * (1 - t / 0.55) + ring(tooth / 62, 1900, 0.004) * 0.2 * (1 - t / 0.55);
    });
  },
  count: () => make(0.16, (t) => ring(t, 880, 0.045) + ring(t, 1760, 0.02) * 0.2),
  shoot: () => {
    const soft = dull(0.5);
    return make(0.3, (t, noise) => soft(noise) * (burst(t, 0.011) + 0.75 * burst(t - 0.07, 0.018)) + ring(t - 0.07, 190, 0.02) * 0.4);
  },
  // The first touch of a pen on paper.
  write: () => {
    const soft = dull(0.35);
    return make(0.09, (t, noise) => soft(noise) * burst(t, 0.016) + ring(t, 520, 0.01) * 0.3);
  },
};

/** What the card sounds like. Silent until `unlock`, after a touch. */
export const makeSound = () => {
  let context: AudioContext | null = null;
  let master: AudioNode | null = null;
  const buffers = new Map<Noise, AudioBuffer>();
  return {
    unlock: () => {
      const audio = takeSound();
      if (!audio || context === audio) return;
      context = audio;
      const limit = audio.createDynamicsCompressor();
      limit.threshold.value = -8;
      limit.connect(audio.destination);
      master = limit;
    },
    /** `much` is how hard, from 0 to 1. */
    play: (kind: Noise, much = 1) => {
      if (!context || !master) return;
      let buffer = buffers.get(kind);
      if (!buffer) {
        const samples = RECIPES[kind]();
        buffer = context.createBuffer(1, samples.length, RATE);
        buffer.getChannelData(0).set(samples);
        buffers.set(kind, buffer);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = 0.94 + Math.random() * 0.12;
      const level = context.createGain();
      level.gain.value = LOUDNESS[kind] * much;
      source.connect(level).connect(master);
      source.start();
    },
    stop: () => {
      master?.disconnect();
      if (context) restSound();
      context = master = null;
    },
  };
};
export type Sound = ReturnType<typeof makeSound>;
