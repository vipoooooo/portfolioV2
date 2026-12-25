import { PerspectiveCamera, Scene, type WebGLRenderer } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { warmUp } from "./warmUp";

/** Writes down what happens, in order. */
const setUp = () => {
  const log: string[] = [];
  let compiled = () => {};
  const renderer = {
    compileAsync: () => {
      log.push("compile");
      return new Promise<void>((done) => (compiled = done));
    },
    render: () => log.push("try out"),
  } as unknown as WebGLRenderer;
  const camera = new PerspectiveCamera();
  let gone = false;
  const start = (night: boolean) =>
    warmUp({
      renderer, scene: new Scene(), camera: () => camera, night,
      light: (dark, lamp) => log.push(`light ${dark} ${lamp}`),
      show: () => log.push("show"),
      gone: () => gone,
    });
  return {
    log, start,
    leave: () => (gone = true),
    ready: async () => {
      log.length = 0;
      compiled();
      await vi.advanceTimersByTimeAsync(0);
    },
  };
};

describe("warmUp", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("begins with the light that is on now", () => {
    const day = setUp();
    void day.start(false);
    expect(day.log).toEqual(["light 0 0", "compile"]);
    const night = setUp();
    void night.start(true);
    expect(night.log).toEqual(["light 1 1", "compile"]);
  });

  it("draws once by itself, and the real picture over it before anyone sees that", async () => {
    const { log, start, ready } = setUp();
    void start(false);
    await ready();
    // The scene may have drawn in the meantime, in its own light.
    expect(log).toEqual(["light 0 0", "try out", "show"]);
  });

  it("goes on to dusk and night a moment later, so that the page is not held up", async () => {
    const { log, start, ready } = setUp();
    const done = start(false);
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      await ready();
      await vi.advanceTimersByTimeAsync(1000);
      seen.push(log[0]);
    }
    await done;
    expect(seen).toEqual(["light 0 0", "light 0.5 0.5", "light 1 1"]);
  });

  it("draws nothing any more once the scene is gone", async () => {
    const { log, start, ready, leave } = setUp();
    const done = start(true);
    leave();
    await ready();
    await done;
    expect(log).toEqual([]);
  });
});
