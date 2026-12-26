import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Texture, type WebGLRenderer } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { warmUp } from "./warmUp";

/** Writes down what happens, in order. */
const setUp = (scene = new Scene(), log: string[] = []) => {
  let compiled = () => {};
  const renderer = {
    compileAsync: (what: { name: string }) => {
      log.push(what.name ? `compile ${what.name}` : "compile");
      return new Promise<void>((done) => (compiled = done));
    },
    initTexture: ({ name }: Texture) => log.push(`send ${name}`),
    properties: { get: () => ({}) },
    render: () => log.push("try out"),
  } as unknown as WebGLRenderer;
  const camera = new PerspectiveCamera();
  let gone = false;
  const start = (night: boolean) =>
    warmUp({
      renderer, scene, camera: () => camera, night,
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
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  // Lets the ones that are still waiting give up, or they keep the next test waiting.
  afterEach(async () => {
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
  });

  it("begins with the light that is on now", async () => {
    const day = setUp();
    const done = day.start(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(day.log).toEqual(["light 0 0", "compile"]);
    day.leave();
    await day.ready();
    await done;
    const night = setUp();
    void night.start(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(night.log).toEqual(["light 1 1", "compile"]);
  });

  it("draws once by itself, and the real picture over it before anyone sees that", async () => {
    const { log, start, ready } = setUp();
    void start(false);
    await vi.advanceTimersByTimeAsync(0);
    await ready();
    // The scene may have drawn in the meantime, in its own light.
    expect(log).toEqual(["light 0 0", "try out", "show"]);
  });

  it("goes on to dusk and night a moment later, so that the page is not held up", async () => {
    const { log, start, ready } = setUp();
    const done = start(false);
    const seen: string[] = [];
    await vi.advanceTimersByTimeAsync(0);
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
    await vi.advanceTimersByTimeAsync(0);
    leave();
    await ready();
    await done;
    expect(log).toEqual([]);
  });

  it("does one picture or material at a time, so that a finger is never kept waiting", async () => {
    const scene = new Scene();
    for (const name of ["wood", "steel"]) {
      const map = Object.assign(new Texture(), { name });
      const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ map }));
      scene.add(Object.assign(mesh, { name }));
    }
    const { log, start, ready } = setUp(scene);
    void start(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(log).toEqual(["send wood", "send steel", "light 0 0", "compile wood"]);
    await ready();
    await vi.advanceTimersByTimeAsync(100);
    expect(log).toEqual(["light 0 0", "compile steel"]);
  });

  it("lets the pieces on the page take turns", async () => {
    const [one, two] = [setUp(), setUp()];
    void one.start(false);
    void two.start(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(one.log).toEqual(["light 0 0", "compile"]);
    expect(two.log).toEqual([]);
    await one.ready();
    await vi.advanceTimersByTimeAsync(0);
    expect(two.log).toEqual(["light 0 0", "compile"]);
  });

  it("does not wait forever for one that never gets ready", async () => {
    const [stuck, next] = [setUp(), setUp()];
    void stuck.start(false);
    void next.start(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(next.log).toContain("compile");
  });
});
