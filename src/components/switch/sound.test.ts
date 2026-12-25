import { afterEach, describe, expect, it, vi } from "vitest";
import { makeClick } from "./sound";

afterEach(() => vi.unstubAllGlobals());

/** Enough of the browser's sound to make a click, unless something is put in its place. */
const stubSound = (instead: object = {}) => {
  const start = vi.fn();
  const node = { connect: (to: unknown) => to, gain: { value: 1 } };
  const context = {
    state: "running",
    destination: {},
    createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => ({ ...node, playbackRate: { value: 1 }, start }),
    createGain: () => node,
    close: () => Promise.resolve(),
    ...instead,
  };
  vi.stubGlobal("AudioContext", vi.fn(() => context));
  return start;
};

describe("the click of the switch", () => {
  it("is only heard after a press", () => {
    const start = stubSound();
    const click = makeClick();
    click.play("down");
    expect(AudioContext).not.toHaveBeenCalled();
    click.unlock();
    click.play("down");
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("never holds up the light when the browser has no sound to give", () => {
    vi.stubGlobal("AudioContext", vi.fn(() => {
      throw new DOMException("Too many", "NotSupportedError");
    }));
    const click = makeClick();
    expect(() => click.unlock()).not.toThrow();
    expect(() => click.play("up")).not.toThrow();
  });

  it("never holds up the light when the sound breaks halfway", () => {
    stubSound({
      createBufferSource: () => {
        throw new DOMException("Gone", "InvalidStateError");
      },
    });
    const click = makeClick();
    click.unlock();
    expect(() => click.play("up")).not.toThrow();
  });
});
