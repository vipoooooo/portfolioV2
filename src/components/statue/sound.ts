import { restSound, soundReady, takeSound } from "../shared/pageSound";
import { loadRecording, REAL_RATE, type Recording } from "./recording";
import type { Blow } from "./room";
import { crackle, grind, knock, RATE } from "./stone";

const LOUDNESS = 0.72;
/** How much of the room is heard behind it. */
const ECHO = 0.22;
/** Sounds a second, and how many may come at once. */
const MOST = { second: 45, together: 14 };
/** How long mending takes, in seconds. The last piece lands at the end. */
const MENDING = 0.85;

/** Lumps come in these sizes; each has a few knocks, so none repeats. */
const SIZES = [0, 0.18, 0.4, 0.68, 1];
const EACH = 4;

const between = (low: number, high: number) => low + Math.random() * (high - low);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/**
 * A bare room, a few metres wide: early echoes, then a short tail.
 * Safari only takes an echo with the rate of the device, 48000 on an iPhone.
 */
const makeEcho = (rate: number) => {
  const sides = [0, 1].map(() => {
    const echo = new Float32Array(Math.round(rate * 0.38));
    for (let i = 0; i < 9; i++) {
      const at = between(0.004, 0.045);
      echo[Math.floor(at * rate)] += (Math.random() < 0.5 ? -1 : 1) * 0.5 * Math.exp(-at / 0.03);
    }
    let soft = 0;
    for (let i = Math.floor(rate * 0.012); i < echo.length; i++) {
      // High tones are lost first.
      const dull = 0.35 + 0.5 * (i / echo.length);
      soft = soft * dull + (Math.random() * 2 - 1) * (1 - dull);
      echo[i] += soft * 0.22 * Math.exp(-i / rate / 0.065);
    }
    return echo;
  });
  return sides;
};

/** Works everything out before it is needed: a few milliseconds a sound. */
const makeTakes = () => ({
  hammer: Array.from({ length: EACH }, () => knock(0.85, 1)),
  knocks: SIZES.map((size) => Array.from({ length: EACH }, () => knock(size, 0.75))),
  cracks: [0.09, 0.14, 0.2, 0.28].map((seconds) => crackle(seconds)),
  grind: grind(MENDING * 0.8),
});

type Take = Float32Array<ArrayBufferLike>;

/** How loud the made sounds are underneath the real ones. */
const UNDER = 0.6;

export const makeVoices = (
  context: BaseAudioContext,
  out: AudioNode,
  takes = makeTakes()
) => {
  const buffers = new Map<Take, AudioBuffer>();
  const load = (sides: Take[], rate = RATE) => {
    const buffer = context.createBuffer(sides.length, sides[0].length, rate);
    sides.forEach((side, i) => buffer.getChannelData(i).set(side));
    return buffer;
  };
  const echo = context.createConvolver();
  echo.normalize = false;
  echo.buffer = load(makeEcho(context.sampleRate), context.sampleRate);
  const far = context.createGain();
  far.gain.value = ECHO;
  echo.connect(far).connect(out);

  /** Softer blows are not just quieter but duller too. */
  const play = (take: Take, loud: number, side = 0, wait = 0, speed = between(0.93, 1.09)) => {
    let buffer = buffers.get(take);
    if (!buffer) buffers.set(take, (buffer = load([take])));
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2600 + 15000 * Math.min(loud, 1);
    const gain = context.createGain();
    gain.gain.value = loud;
    const pan = context.createStereoPanner();
    pan.pan.value = Math.min(Math.max(side, -0.7), 0.7);
    source.connect(filter).connect(gain).connect(pan);
    pan.connect(out);
    pan.connect(echo);
    source.start(context.currentTime + wait);
  };
  /** The knock of a lump of this size, from 0, a pebble, to 1, the bust. */
  const knockOf = (size: number) => {
    const near = SIZES.reduce(
      (best, value, i) => (Math.abs(value - size) < Math.abs(SIZES[best] - size) ? i : best), 0
    );
    return pick(takes.knocks[near]);
  };

  /** Played slower, the same stone sounds larger, but too slow it booms. */
  const playReal = (take: Take, loud: number, side: number, wait: number, speed: number) =>
    play(take, loud, side, wait, (speed * between(0.92, 1.09) * REAL_RATE) / RATE);
  /** Until the recording is there, the made sounds do it alone. */
  let real: Recording | null = null;
  const under = () => (real ? UNDER : 1);
  const land = (loud: number, size: number, side: number, wait = 0) => {
    play(knockOf(size), loud * under(), side, wait);
    if (!real) return;
    if (size > 0.8) playReal(real.snap, loud * 0.8, side, wait, 1);
    else playReal(pick(real.clicks), loud, side, wait, 1.3 - 0.75 * size);
  };

  return {
    use: (recording: Recording) => void (real = recording),
    /** Steel on stone. */
    strike: (strength: number, side: number) => {
      const loud = 0.95 * strength ** 0.8;
      play(pick(takes.hammer), loud * under(), side);
      if (real) playReal(real.snap, loud * 0.75, side, 0, 1.18);
    },
    /** A lump lands on the floor, or on another one. */
    land: (strength: number, size: number, side: number) =>
      land((0.3 + 0.6 * size) * Math.min(strength * 1.5, 1) ** 0.55, size, side),
    /** It splits, and this many lumps come off. */
    split: (parts: number, side: number) => {
      const loud = 0.45 + 0.05 * Math.min(parts, 8);
      play(takes.cracks[Math.min(Math.floor(Math.log2(parts + 1)), 4) - 1], loud * under(), side);
      // The more comes off, the larger it sounds.
      if (real) playReal(real.whole, loud, side, 0.012, 1.25 - 0.025 * Math.min(parts, 10));
    },
    /** The pieces grind back into place, knocking together, until it is whole. */
    mend: () => {
      play(takes.grind, 0.3, 0, MENDING * 0.2, 1);
      const count = 26;
      for (let i = 0; i < count; i++) {
        // More and more of them, from the ground up.
        const at = MENDING * (0.28 + 0.7 * Math.sqrt(i / count)) + between(-0.012, 0.012);
        land(between(0.1, 0.34), between(0, 0.55), between(-0.35, 0.35), at);
      }
      land(0.8, 1, 0, MENDING);
      land(0.3, 0.4, 0.1, MENDING + 0.022);
      for (let i = 0; i < 4; i++)
        land(between(0.04, 0.1), 0, between(-0.4, 0.4), MENDING + between(0.1, 0.4));
    },
  };
};

/** What the sculpture sounds like. Silent until someone touched the page. */
export const makeSound = (muted = false) => {
  const takes = makeTakes();
  let recording: Recording | null = null;
  loadRecording().then(
    (loaded) => {
      recording = loaded;
      voices?.use(loaded);
    },
    () => {} // The made sounds do without it.
  );
  let context: AudioContext | null = null;
  let voices: ReturnType<typeof makeVoices> | null = null;
  let master: GainNode | null = null;
  let limit: DynamicsCompressorNode | null = null;
  /** How loud each thing still is, so that one blow is heard once. */
  const ringing = new Map<number, number>();
  let budget = MOST.together;

  const mute = (next: boolean) => {
    muted = next;
    if (context) master?.gain.setTargetAtTime(muted ? 0 : LOUDNESS, context.currentTime, 0.015);
  };
  const spend = () => {
    if (budget < 1) return false;
    budget--;
    return true;
  };

  /** Browsers only allow sound from a press or a tap. */
  const unlock = () => {
    const audio = takeSound();
    if (audio && !context) {
      context = audio;
      master = context.createGain();
      // Only catches the peaks when a lot happens at once.
      limit = context.createDynamicsCompressor();
      limit.threshold.value = -8;
      limit.knee.value = 4;
      limit.ratio.value = 20;
      limit.attack.value = 0.001;
      limit.release.value = 0.08;
      master.connect(limit).connect(context.destination);
      voices = makeVoices(context, master, takes);
      if (recording) voices.use(recording);
      mute(muted);
    }
  };

  return {
    unlock,
    /** It is about to drop in by itself: heard if they pressed anything before. */
    arrive: () => {
      if (soundReady()) unlock();
    },
    /** What happened in this moment, and how many new parts it left. */
    hear: (blows: Blow[], seconds: number, broken: number) => {
      budget = Math.min(budget + MOST.second * seconds, MOST.together);
      for (const [thing, loud] of ringing) {
        const left = loud * Math.exp(-7 * seconds);
        if (left < 0.005) ringing.delete(thing);
        else ringing.set(thing, left);
      }
      if (!voices) return;
      const loudest = [...blows].sort((a, b) => b.strength - a.strength);
      if (broken > 0 && spend()) voices.split(broken, (loudest[0]?.point.x ?? 0) * 0.9);
      for (const { kind, thing, size, strength, point } of loudest) {
        if (strength < (ringing.get(thing) ?? 0) + 0.015) continue;
        ringing.set(thing, strength);
        if (!spend()) return;
        const side = point.x * 0.9;
        if (kind === "steel") voices.strike(strength, side);
        else if (kind === "ball") voices.land(strength, 0.75, side);
        else if (kind === "plaster") voices.land(strength, size, side);
        else voices.land(strength * 0.3, 0, side);
      }
    },
    mend: () => voices?.mend(),
    /** A part clicks into its place. */
    seat: () => voices?.land(0.45, 0.5, 0),
    mute,
    stop: () => {
      voices = null;
      if (context) restSound();
      limit?.disconnect();
      context = null;
    },
  };
};
