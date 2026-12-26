import { PRINT } from "./session";

const RATE = 24000;

export type Noise = "press" | "key" | "notch" | "count" | "last" | "shoot" | "print" | "land" | "slide";
const LOUDNESS: Record<Noise, number> = { press: 0.3, key: 0.2, notch: 0.13, count: 0.09, last: 0.09, shoot: 0.34, print: 0.13, land: 0.3, slide: 0.16 };

const make = (long: number, at: (t: number, noise: number) => number) =>
  Float32Array.from({ length: Math.round(RATE * long) }, (_, i) => {
    const t = i / RATE;
    return at(t, Math.random() * 2 - 1) * Math.min(i / 16, 1) * Math.min((long - t) * 60, 1);
  });
const ring = (t: number, tone: number, fall: number) => (t < 0 ? 0 : Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / fall));
const burst = (t: number, fall: number) => (t < 0 ? 0 : Math.exp(-t / fall));

const RECIPES: Record<Noise, () => Float32Array> = {
  press: () => {
    let dull = 0;
    return make(0.14, (t, noise) => {
      dull += (noise - dull) * 0.3;
      return ring(t, 118, 0.03) * 0.8 + ring(t, 1240, 0.012) * 0.16 + dull * burst(t, 0.012);
    });
  },
  // A small button, lighter than the big one.
  key: () => {
    let dull = 0;
    return make(0.09, (t, noise) => {
      dull += (noise - dull) * 0.45;
      return ring(t, 310, 0.014) * 0.6 + ring(t, 2150, 0.007) * 0.2 + dull * burst(t, 0.007);
    });
  },
  // A steel ball that falls into the next notch of the dial.
  notch: () => make(0.05, (t, noise) => ring(t, 1650, 0.005) * 0.6 + ring(t, 3900, 0.003) * 0.35 + noise * burst(t, 0.0025) * 0.8),
  count: () => make(0.16, (t) => ring(t, 880, 0.045) + ring(t, 1760, 0.02) * 0.2),
  last: () => make(0.22, (t) => ring(t, 1175, 0.06) + ring(t, 2350, 0.025) * 0.2),
  // A mirror that swings up, the shutter, and the lamps that charge again.
  shoot: () => {
    let dull = 0;
    return make(0.75, (t, noise) => {
      dull += (noise - dull) * 0.5;
      const clack = dull * (burst(t, 0.011) + 0.75 * burst(t - 0.075, 0.018)) + ring(t - 0.075, 190, 0.02) * 0.4;
      return clack + noise * burst(t, 0.05) * 0.13 + Math.sin(2 * Math.PI * (2600 * t + 1500 * t * t)) * 0.014 * burst(t, 0.3);
    });
  },
  // A motor, with a click for every line that is printed.
  print: () => {
    let dull = 0;
    return make(PRINT, (t, noise) => {
      dull += (noise - dull) * 0.12;
      const motor = Math.sin(2 * Math.PI * 62 * t) * 0.5 + Math.sin(2 * Math.PI * 124 * t + 2 * Math.sin(2 * Math.PI * 3.1 * t)) * 0.26;
      const line = (t * 6.4) % 1;
      const head = noise * Math.exp(-line * 26) * 0.35 + Math.sin(2 * Math.PI * 415 * t) * Math.exp(-line * 9) * 0.16;
      return (motor + dull * 0.9 + head) * Math.min(t / 0.25, 1) * Math.min((PRINT - t) / 0.3, 1);
    });
  },
  // Stiff paper on steel.
  land: () => {
    let dull = 0;
    return make(0.3, (t, noise) => {
      dull += (noise - dull) * 0.6;
      const hop = burst(t, 0.012) + 0.4 * burst(t - 0.16, 0.012);
      return dull * hop + ring(t, 640, 0.03) * 0.2 + ring(t, 1530, 0.05) * 0.1 + ring(t - 0.16, 640, 0.02) * 0.08;
    });
  },
  // Paper that is pulled out from between paper.
  slide: () => {
    let dull = 0;
    return make(0.34, (t, noise) => {
      dull += (noise - dull) * 0.42;
      return dull * (0.7 * Math.sin(Math.PI * Math.min(t / 0.2, 1)) + 1.1 * burst(t - 0.27, 0.012));
    });
  },
};

/** What the booth sounds like. Silent until `unlock`, after a touch. */
export const makeSound = () => {
  let context: AudioContext | null = null;
  let master: AudioNode | null = null;
  let stopped = false;
  let motor: AudioBufferSourceNode | null = null;
  const buffers = new Map<Noise, AudioBuffer>();
  return {
    /** Browsers only allow sound from a press or a tap. */
    unlock: () => {
      if (stopped || typeof AudioContext === "undefined") return;
      if (!context) {
        context = new AudioContext();
        const limit = context.createDynamicsCompressor();
        limit.threshold.value = -8;
        limit.connect(context.destination);
        master = limit;
      }
      if (context.state !== "running") context.resume().catch(() => {});
    },
    play: (kind: Noise) => {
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
      const level = context.createGain();
      level.gain.value = LOUDNESS[kind];
      source.connect(level).connect(master);
      source.start();
      if (kind === "print") motor = source;
    },
    /** For when someone leaves while it prints. */
    hush: () => {
      motor?.stop();
      motor = null;
    },
    stop: () => {
      stopped = true;
      context?.close().catch(() => {});
      context = null;
    },
  };
};
export type Sound = ReturnType<typeof makeSound>;
