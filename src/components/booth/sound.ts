import { TURN } from "./hall";
import { PRINT } from "./session";

const RATE = 24000;

export type Noise = "press" | "count" | "last" | "shoot" | "print" | "land" | "tap" | "stick" | "roll";
const LOUDNESS: Record<Noise, number> = { press: 0.3, count: 0.09, last: 0.09, shoot: 0.34, print: 0.13, land: 0.3, tap: 0.1, stick: 0.3, roll: 0.42 };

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
  // A finger on glass, and the machine that says it noticed.
  tap: () => make(0.09, (t, noise) => ring(t, 1320, 0.018) * 0.7 + ring(t, 230, 0.012) * 0.6 + noise * burst(t, 0.002) * 0.3),
  // A hand that presses paper onto steel.
  stick: () => {
    let dull = 0;
    return make(0.35, (t, noise) => {
      dull += (noise - dull) * 0.35;
      return dull * burst(t, 0.025) * 1.4 + ring(t, 96, 0.07) * 0.8 + ring(t, 341, 0.09) * 0.14;
    });
  },
  // Hundreds of kilos on iron wheels over concrete, and then they stand.
  roll: () => {
    let [deep, dull, gate] = [0, 0, 0];
    const end = TURN - 0.03;
    return make(TURN + 0.55, (t, noise) => {
      const part = Math.min(t / end, 1);
      const speed = Math.sin(Math.PI * part) ** 1.6;
      deep += (noise - deep) * 0.018;
      dull += (noise - dull) * (0.05 + 0.16 * speed);
      // Joints in the floor go by, faster in the middle of the turn.
      gate = (part - Math.sin(2 * Math.PI * part) / (2 * Math.PI)) * 11;
      const joint = Math.exp(-(gate % 1) * 9);
      const wheels = (deep * 5 + dull * 0.8) * speed * (0.75 + 0.6 * joint);
      const squeak = Math.sin(2 * Math.PI * (1480 * t + 60 * Math.sin(5 * t))) * 0.012 * speed * joint;
      const stand = t - end;
      const thud = ring(stand, 54, 0.13) * 0.95 + ring(stand, 131, 0.06) * 0.4 + ring(stand - 0.09, 71, 0.07) * 0.35;
      return wheels + squeak + thud + (stand > 0 ? dull * burst(stand, 0.03) * 0.9 : 0);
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
