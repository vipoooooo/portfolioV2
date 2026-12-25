import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let allowed: boolean;
let made: { state: string; resume: () => Promise<void>; suspend: () => Promise<void> }[];

class Context {
  state = "suspended";
  constructor() {
    made.push(this);
  }
  /** Like a browser: it only settles once it is allowed. */
  resume = () =>
    allowed
      ? Promise.resolve().then(() => void (this.state = "running"))
      : new Promise<void>(() => {});
  suspend = async () => void (this.state = "suspended");
}

const settle = () => new Promise((done) => setTimeout(done));
let page: typeof import("./pageSound");
let leave: () => void;

beforeEach(async () => {
  allowed = true;
  made = [];
  vi.stubGlobal("AudioContext", Context);
  vi.resetModules();
  page = await import("./pageSound");
  leave = page.listenForTouch();
});
afterEach(() => {
  leave();
  vi.unstubAllGlobals();
});

describe("the page's sound", () => {
  it("is not ready before anyone touched the page", () => {
    expect(page.soundReady()).toBe(false);
    expect(made).toHaveLength(0);
  });

  it("is ready after a press anywhere, and rests until it is needed", async () => {
    window.dispatchEvent(new Event("pointerup"));
    await settle();
    expect(page.soundReady()).toBe(true);
    expect(made[0].state).toBe("suspended");
    expect(page.takeSound()).toBe(made[0]);
    await settle();
    expect(made[0].state).toBe("running");
  });

  it("tries again after a swipe, which browsers do not count", async () => {
    allowed = false;
    window.dispatchEvent(new Event("touchend"));
    await settle();
    expect(page.soundReady()).toBe(false);
    allowed = true;
    window.dispatchEvent(new Event("click"));
    await settle();
    expect(page.soundReady()).toBe(true);
    expect(made).toHaveLength(1);
  });

  it("does not fall silent when it is needed at that very press", async () => {
    window.dispatchEvent(new Event("pointerup"));
    page.takeSound();
    await settle();
    expect(made[0].state).toBe("running");
  });

  it("does without when the browser has no sound", () => {
    vi.stubGlobal("AudioContext", undefined);
    window.dispatchEvent(new Event("pointerup"));
    expect(page.takeSound()).toBeNull();
  });
});
