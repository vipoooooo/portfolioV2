import type { RecordInfo } from "../../data/records.data";

const PROGRAM = "/play/needle.js";
const RATE = 24000;

export type Noise = "drop" | "lift" | "park" | "switch" | "land";

/** Small mechanical sounds, worked out once: a body that rings, and some noise. */
const make = (long: number, at: (t: number, noise: number) => number) =>
  Float32Array.from({ length: RATE * long }, (_, i) => {
    const t = i / RATE;
    return at(t, Math.random() * 2 - 1) * Math.min(i / 20, 1) * Math.min((long - t) * 60, 1);
  });
const ring = (t: number, tone: number, fall: number) => Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / fall);

const makeNoises = (): Record<Noise, Float32Array> => {
  let dull = 0;
  const soften = (noise: number, by: number) => (dull += (noise - dull) * by);
  return {
    // Through the needle, so it booms a little in the speakers.
    drop: make(0.4, (t, noise) => ring(t, 62, 0.07) * 0.8 + soften(noise, 0.3) * Math.exp(-t / 0.03) * 0.9 + (t > 0.09 ? noise * Math.exp(-(t - 0.09) / 0.008) * 0.25 : 0)),
    lift: make(0.16, (t, noise) => ring(t, 95, 0.02) * 0.4 + noise * Math.exp(-t / 0.006) * 0.3),
    park: make(0.14, (t, noise) => ring(t, 620, 0.012) * 0.3 + soften(noise, 0.5) * Math.exp(-t / 0.012) * 0.7),
    switch: make(0.1, (t, noise) => ring(t, 1500, 0.006) * 0.3 + noise * Math.exp(-t / 0.003) * 0.4 + (t > 0.03 ? ring(t - 0.03, 900, 0.008) * 0.2 : 0)),
    land: make(0.26, (t, noise) => ring(t, 105, 0.03) * 0.7 + soften(noise, 0.16) * Math.exp(-t / 0.035) * 1.2),
  };
};
const LOUDNESS: Record<Noise, number> = { drop: 0.5, lift: 0.3, park: 0.3, switch: 0.35, land: 0.55 };

interface Song {
  sides: Float32Array[];
  rate: number;
  seconds: number;
}

/** What comes out of the speakers. Silent until `unlock`, after a touch. */
export const makeSound = (onSeconds: (seconds: number) => void, volume: number) => {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let needle: AudioWorkletNode | null = null;
  let stopped = false;
  const noises = makeNoises();
  const buffers = new Map<Noise, AudioBuffer>();
  const songs = new Map<string, Promise<Song>>();
  /** What the needle must know once it is there. */
  let wanted: { song: Song | null; seconds: number; rate: number; down: boolean } = {
    song: null, seconds: 0, rate: 0, down: false,
  };

  const tell = (data: object) => needle?.port.postMessage(data);
  const tellSong = () => {
    const { song } = wanted;
    // An empty groove until the song has arrived.
    tell({ song: song?.sides ?? null, sampled: song?.rate ?? RATE });
    tell({ seconds: wanted.seconds });
  };
  /** An ear hears loudness in steps of the same ratio. */
  const curve = (level: number) => level ** 1.7;

  const load = (info: RecordInfo) => {
    let song = songs.get(info.id);
    if (song) return song;
    song = (async () => {
      if (!info.preview) throw new Error("There is no preview");
      const answer = await fetch(info.preview);
      if (!answer.ok) throw new Error("The preview is gone");
      // Decoding does not need sound to be allowed yet.
      const buffer = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await answer.arrayBuffer());
      return {
        sides: Array.from({ length: Math.min(buffer.numberOfChannels, 2) }, (_, i) => buffer.getChannelData(i)),
        rate: buffer.sampleRate,
        seconds: buffer.duration,
      };
    })();
    // A failed one may be tried again.
    song.catch(() => songs.delete(info.id));
    songs.set(info.id, song);
    return song;
  };

  return {
    /** Browsers only allow sound from a press or a tap. */
    unlock: () => {
      if (stopped || typeof AudioContext === "undefined") return;
      if (!context) {
        const made = new AudioContext();
        context = made;
        master = made.createGain();
        master.gain.value = curve(volume);
        const limit = made.createDynamicsCompressor();
        limit.threshold.value = -6;
        limit.ratio.value = 12;
        master.connect(limit).connect(made.destination);
        made.audioWorklet?.addModule(PROGRAM).then(
          () => {
            if (stopped || !master) return;
            needle = new AudioWorkletNode(made, "needle", { numberOfInputs: 0, outputChannelCount: [2] });
            needle.port.onmessage = ({ data }) => data !== null && onSeconds(data);
            needle.connect(master);
            tellSong();
            tell({ rate: wanted.rate, down: wanted.down });
          },
          () => {} // Without it the player still turns, silently.
        );
      }
      if (context.state !== "running") context.resume().catch(() => {});
    },
    load,
    /** The song under the needle, or none. */
    use: (song: Song | null) => {
      wanted = { ...wanted, song, seconds: 0 };
      tellSong();
    },
    seek: (seconds: number) => {
      wanted.seconds = seconds;
      tell({ seconds });
    },
    /** How fast the record turns, and whether the needle is in it. */
    turn: (rate: number, down: boolean) => {
      if (rate === wanted.rate && down === wanted.down) return;
      wanted.rate = rate;
      wanted.down = down;
      tell({ rate, down });
    },
    setVolume: (level: number) => {
      volume = level;
      if (context) master?.gain.setTargetAtTime(curve(level), context.currentTime, 0.02);
    },
    noise: (kind: Noise, wait = 0) => {
      if (!context || !master) return;
      let buffer = buffers.get(kind);
      if (!buffer) {
        buffer = context.createBuffer(1, noises[kind].length, RATE);
        buffer.getChannelData(0).set(noises[kind]);
        buffers.set(kind, buffer);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = 0.94 + Math.random() * 0.12;
      const gain = context.createGain();
      gain.gain.value = LOUDNESS[kind];
      source.connect(gain).connect(master);
      source.start(context.currentTime + wait);
    },
    stop: () => {
      stopped = true;
      needle?.disconnect();
      needle = null;
      context?.close().catch(() => {});
      context = null;
    },
  };
};

export type Sound = ReturnType<typeof makeSound>;
