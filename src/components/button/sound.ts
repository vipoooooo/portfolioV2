import type { SoundName } from "./design";
import { TONES } from "./tones";

const RATE = 24000;

export type Noise = "down" | "tick" | "key" | "tear" | "line";
const LOUDNESS: Record<Noise, number> = { down: 0.3, tick: 0.12, key: 0.24, tear: 0.16, line: 0.07 };

const make = (long: number, at: (t: number, noise: number) => number) =>
  Float32Array.from({ length: RATE * long }, (_, i) => {
    const t = i / RATE;
    return at(t, Math.random() * 2 - 1) * Math.min(i / 16, 1) * Math.min((long - t) * 90, 1);
  });
const ring = (t: number, tone: number, fall: number) => Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / fall);

/** The small sounds of the machine itself, worked out once. */
const makeNoises = (): Record<Noise, Float32Array> => {
  let dull = 0;
  const soften = (noise: number, by: number) => (dull += (noise - dull) * by);
  return {
    down: make(0.12, (t, noise) => ring(t, 128, 0.024) * 0.9 + soften(noise, 0.25) * Math.exp(-t / 0.012)),
    tick: make(0.03, (t, noise) => ring(t, 2600, 0.003) * 0.6 + noise * Math.exp(-t / 0.0016) * 0.7),
    key: make(0.09, (t, noise) => ring(t, 540, 0.01) * 0.5 + soften(noise, 0.6) * Math.exp(-t / 0.006) + (t > 0.034 ? ring(t - 0.034, 820, 0.006) * 0.3 : 0)),
    tear: make(0.24, (t, noise) => noise * Math.min(t / 0.05, 1) * Math.exp(-t / 0.09) * (0.6 + 0.4 * Math.sin(t * 900))),
    line: make(0.055, (t, noise) => (Math.sign(Math.sin(2 * Math.PI * 310 * t)) * 0.5 + soften(noise, 0.7) * 0.6) * Math.exp(-t / 0.05)),
  };
};

/** What the machine sounds like. Silent until `unlock`, after a touch. */
export const makeSound = () => {
  let context: AudioContext | null = null;
  let master: AudioNode | null = null;
  let stopped = false;
  const noises = makeNoises();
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
    noise: (kind: Noise) => {
      if (!context || !master) return;
      let buffer = buffers.get(kind);
      if (!buffer) {
        buffer = context.createBuffer(1, noises[kind].length, RATE);
        buffer.getChannelData(0).set(noises[kind]);
        buffers.set(kind, buffer);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = 0.95 + Math.random() * 0.1;
      const level = context.createGain();
      level.gain.value = LOUDNESS[kind];
      source.connect(level).connect(master);
      source.start();
    },
    /** The sound of the button, exactly as in the code to take home. */
    play: (sound: SoundName) => {
      if (!context || !master) return;
      const now = context.currentTime;
      for (const [type, from, to, loud, long] of TONES[sound]) {
        const wave = context.createOscillator();
        const level = context.createGain();
        wave.type = type;
        wave.frequency.setValueAtTime(from, now);
        wave.frequency.exponentialRampToValueAtTime(to, now + long);
        level.gain.setValueAtTime(loud, now);
        level.gain.exponentialRampToValueAtTime(0.001, now + long);
        wave.connect(level).connect(master);
        wave.start(now);
        wave.stop(now + long);
      }
    },
    stop: () => {
      stopped = true;
      context?.close().catch(() => {});
      context = null;
    },
  };
};
export type Sound = ReturnType<typeof makeSound>;
