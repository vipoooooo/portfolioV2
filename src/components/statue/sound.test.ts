import { Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenForTouch } from "../shared/pageSound";
import type { Blow } from "./room";
import { makeSound } from "./sound";

/** The recording: it only comes when a test says so. */
const { bring } = vi.hoisted(() => ({ bring: vi.fn(async (): Promise<ArrayBuffer> => { throw new Error("offline"); }) }));
vi.mock("../shared/files", () => ({ bring }));

/** Counts what is played. Everything else about the sound card is ignored. */
let started = 0;
let made = 0;
let resting = 0;
let master: { value: number } | null = null;

const param = () => ({
  value: 0,
  setValueAtTime() {},
  exponentialRampToValueAtTime() {},
  linearRampToValueAtTime() {},
  setTargetAtTime(value: number) {
    this.value = value;
  },
});
const node = () => ({
  connect: <T>(to: T) => to,
  start: () => started++,
  disconnect() {},
  stop() {},
  gain: param(),
  frequency: param(),
  Q: param(),
  pan: param(),
  threshold: param(),
  ratio: param(),
  knee: param(),
  attack: param(),
  release: param(),
  playbackRate: param(),
});
class FakeContext {
  state = "suspended";
  currentTime = 0;
  sampleRate = 1000;
  destination = {};
  constructor() {
    made++;
  }
  resume = async () => void (this.state = "running");
  suspend = async () => void ((this.state = "suspended"), resting++);
  close = async () => {};
  createBuffer = (_sides: number, _length: number, sampleRate: number) => ({
    sampleRate, getChannelData: () => new Float32Array(200_000),
  });
  createGain = () => {
    const gain = node();
    master ??= gain.gain;
    return gain;
  };
  /** Safari refuses an echo with another rate than its own, and throws. */
  createConvolver = () => {
    const { sampleRate } = this;
    return Object.defineProperty(node(), "buffer", {
      set: (buffer: { sampleRate: number }) => {
        if (buffer.sampleRate !== sampleRate) throw new Error("NotSupportedError");
      },
    });
  };
  createBufferSource = node;
  createBiquadFilter = node;
  createStereoPanner = node;
  createDynamicsCompressor = node;
}

const blow = (strength: number, kind: Blow["kind"] = "steel", thing = 1): Blow => ({
  kind,
  thing,
  size: 0.3,
  point: new Vector3(),
  normal: new Vector3(0, 1, 0),
  strength,
});

beforeEach(() => {
  started = made = resting = 0;
  master = null;
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});
let leave: () => void;
beforeEach(() => void (leave = listenForTouch()));
afterEach(() => {
  leave();
  vi.unstubAllGlobals();
});

describe("sound", () => {
  it("stays silent until someone touches the bust", () => {
    const sound = makeSound();
    sound.hear([blow(1)], 1 / 60, 5);
    expect(made).toBe(0);
    sound.unlock();
    sound.hear([blow(1)], 1 / 60, 5);
    expect(started).toBeGreaterThan(0);
  });

  it("plays one blow once, although it lasts for several moments", () => {
    const sound = makeSound();
    sound.unlock();
    sound.hear([blow(1)], 1 / 60, 0);
    const once = started;
    for (const left of [0.9, 0.7, 0.5, 0.3]) sound.hear([blow(left)], 1 / 60, 0);
    expect(started).toBe(once);
  });

  it("lets every piece that lands be heard", () => {
    const sound = makeSound();
    sound.unlock();
    sound.hear([1, 2, 3].map((thing) => blow(0.4, "plaster", thing)), 1 / 60, 0);
    expect(started).toBe(3);
  });

  it("plays the real stone as soon as it is loaded", async () => {
    bring.mockResolvedValueOnce(new ArrayBuffer(44 + 2 * 10_485));
    const sound = makeSound();
    sound.unlock();
    await new Promise((done) => setTimeout(done, 10));
    sound.hear([blow(1)], 1 / 60, 0);
    expect(started).toBe(2);
  });

  it("does not pile up when a hundred things fall at once", () => {
    const sound = makeSound();
    sound.unlock();
    for (let i = 0; i < 60; i++)
      sound.hear(
        Array.from({ length: 100 }, (_, thing) => blow(Math.random(), i % 2 ? "plaster" : "block", thing)),
        1 / 60,
        40
      );
    expect(started).toBeLessThan(80);
  });

  it("can be muted, also before the first blow", () => {
    const sound = makeSound(true);
    sound.unlock();
    expect(master?.value).toBe(0);
    sound.mute(false);
    expect(master?.value).toBeGreaterThan(0);
    sound.mute(true);
    expect(master?.value).toBe(0);
  });

  it("does without when the browser has no sound", () => {
    vi.stubGlobal("AudioContext", undefined);
    const sound = makeSound();
    sound.unlock();
    sound.hear([blow(1)], 1 / 60, 3);
    sound.mend();
    sound.stop();
  });

  it("lets go of the sound card with the page", () => {
    const sound = makeSound();
    sound.unlock();
    sound.stop();
    expect(resting).toBe(1);
  });

  it("is heard as it drops in, once the page was touched anywhere", async () => {
    const sound = makeSound();
    sound.arrive();
    expect(made).toBe(0);
    window.dispatchEvent(new Event("pointerup"));
    await new Promise((done) => setTimeout(done));
    sound.arrive();
    sound.hear([blow(1, "plaster")], 1 / 60, 0);
    expect(started).toBeGreaterThan(0);
  });
});
