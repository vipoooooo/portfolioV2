import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";

interface Needle {
  port: { onmessage: (event: { data: object }) => void; postMessage: ReturnType<typeof vi.fn> };
  process: (ins: unknown, outs: Float32Array[][]) => boolean;
  at: number;
}
const RATE = 48000;
let needle: Needle;

beforeEach(() => {
  class AudioWorkletProcessor {
    port = { postMessage: vi.fn() };
  }
  const code = readFileSync("public/play/needle.js", "utf8");
  let made: new () => Needle;
  new Function("AudioWorkletProcessor", "registerProcessor", "sampleRate", code)(
    AudioWorkletProcessor, (_: string, kind: new () => Needle) => (made = kind), RATE
  );
  needle = new made!();
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

const tell = (data: object) => needle.port.onmessage({ data });
/** Runs it, and returns the last stretch of what is heard. */
const listen = (seconds: number) => {
  let out = [new Float32Array(128), new Float32Array(128)];
  for (let i = 0; i < (seconds * RATE) / 128; i++) {
    out = [new Float32Array(128), new Float32Array(128)];
    needle.process([], [out]);
  }
  return out;
};
/** A song that simply rises, so that a sample tells where it was read. */
const ramp = (seconds: number, rate: number) =>
  Float32Array.from({ length: seconds * rate }, (_, i) => i / (seconds * rate));

it("is silent while the needle is up or the record stands still", () => {
  tell({ song: [ramp(4, 24000)], sampled: 24000 });
  tell({ rate: 1, down: false });
  expect(Math.max(...listen(0.3)[0].map(Math.abs))).toBeLessThan(1e-3);
  tell({ rate: 0, down: true });
  listen(1);
  expect(Math.max(...listen(0.3)[0].map(Math.abs))).toBeLessThan(1e-3);
});

it("keeps time, whatever rate the song was recorded at", () => {
  tell({ song: [ramp(4, 24000)], sampled: 24000 });
  tell({ seconds: 1, rate: 1, down: true });
  listen(1);
  const { calls } = needle.port.postMessage.mock;
  expect(calls[calls.length - 1][0]).toBeGreaterThan(1.9);
  expect(calls[calls.length - 1][0]).toBeLessThan(2.05);
});

it("reads backwards when the record turns backwards", () => {
  tell({ song: [ramp(4, 24000)], sampled: 24000 });
  tell({ seconds: 2, rate: -1, down: true });
  listen(0.5);
  const [side] = listen(0.05);
  expect(side[0]).toBeGreaterThan(side[127]);
  expect(side[127]).toBeGreaterThan(0.2);
});

it("stops at the end instead of running past it", () => {
  tell({ song: [ramp(1, 24000)], sampled: 24000 });
  tell({ seconds: 0.9, rate: 1, down: true });
  const [side] = listen(1);
  expect(side.every(Number.isFinite)).toBe(true);
  expect(needle.at).toBe(23999);
});

it("is not hurried by a song that arrives while the record turns", () => {
  tell({ rate: 1, down: true });
  listen(0.5);
  tell({ song: [ramp(4, 24000)], sampled: 24000 });
  tell({ seconds: 1 });
  listen(0.5);
  expect(needle.at / 24000).toBeGreaterThan(1.4);
  expect(needle.at / 24000).toBeLessThan(1.6);
});
