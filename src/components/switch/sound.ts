const RATE = 44100;
const LOUDNESS = 0.16;

/** Tones of the metal, each with how loud it is and how fast it dies away. */
type Tone = [pitch: number, loud: number, fall: number];
/** One knock: when, how hard, and what it sets ringing. */
type Knock = [at: number, hard: number, tones: Tone[]];

/** The spring lets go, and the lever lands on the other side of the neck. */
const CLICKS: Record<"up" | "down", Knock[]> = {
  up: [
    [0, 0.35, [[4300, 0.5, 0.0016], [6900, 0.3, 0.001]]],
    [0.009, 1, [[2850, 0.5, 0.0042], [4720, 0.34, 0.003], [7350, 0.2, 0.0018], [310, 0.5, 0.009]]],
    [0.021, 0.16, [[3100, 0.5, 0.003], [5200, 0.3, 0.002]]],
  ],
  down: [
    [0, 0.35, [[3700, 0.5, 0.0016], [6100, 0.3, 0.001]]],
    [0.008, 1, [[2150, 0.5, 0.0048], [3640, 0.34, 0.0034], [6050, 0.18, 0.0018], [215, 0.7, 0.012]]],
    [0.019, 0.2, [[2400, 0.5, 0.003], [4100, 0.3, 0.002]]],
  ],
};

const make = (knocks: Knock[]) =>
  Float32Array.from({ length: RATE * 0.09 }, (_, i) =>
    knocks.reduce((sum, [at, hard, tones]) => {
      const t = i / RATE - at;
      if (t < 0) return sum;
      const scrape = (Math.random() * 2 - 1) * Math.exp(-t / 0.0009) * 0.6;
      const ring = tones.reduce(
        (all, [pitch, loud, fall]) => all + Math.sin(2 * Math.PI * pitch * t) * loud * Math.exp(-t / fall),
        0
      );
      return sum + hard * (scrape + ring);
    }, 0)
  );

/** The click of the switch. Silent until `unlock`, after a press. */
export const makeClick = () => {
  let context: AudioContext | null = null;
  const buffers = new Map<"up" | "down", AudioBuffer>();
  const bufferOf = (audio: AudioContext, way: "up" | "down") => {
    let buffer = buffers.get(way);
    if (!buffer) {
      const sound = make(CLICKS[way]);
      buffer = audio.createBuffer(1, sound.length, RATE);
      buffer.getChannelData(0).set(sound);
      buffers.set(way, buffer);
    }
    return buffer;
  };
  /** A click is an extra: without it the light still has to change. */
  const quietly = (work: () => void) => {
    try {
      work();
    } catch {
      // Then the switch is silent.
    }
  };
  return {
    /** Browsers only allow sound from a press or a tap. */
    unlock: () =>
      quietly(() => {
        if (typeof AudioContext === "undefined") return;
        if (!context) {
          context = new AudioContext();
          // Ready before the snap, when everything else changes too.
          bufferOf(context, "up");
          bufferOf(context, "down");
        }
        if (context.state !== "running") context.resume().catch(() => {});
      }),
    /** Whether it is heard at this moment. */
    get runs() {
      return context?.state === "running";
    },
    play: (way: "up" | "down", loud = 1) =>
      quietly(() => {
        if (!context) return;
        const source = context.createBufferSource();
        source.buffer = bufferOf(context, way);
        // Never twice exactly the same.
        source.playbackRate.value = 0.97 + Math.random() * 0.06;
        const level = context.createGain();
        level.gain.value = LOUDNESS * loud;
        source.connect(level).connect(context.destination);
        source.start();
      }),
    stop: () => {
      context?.close().catch(() => {});
      context = null;
    },
  };
};
export type Click = ReturnType<typeof makeClick>;
