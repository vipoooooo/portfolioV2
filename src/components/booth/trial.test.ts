import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import type { Photo } from "./scene";
import { Trial } from "./trial";

beforeEach(() => stubBrowser());
afterEach(restoreBrowser);

const run = (trial: Trial, seconds: number) => {
  let gone = 0;
  for (let i = 0; i < seconds * 60; i++) gone += Number(trial.step(1 / 60));
  return gone;
};
const stubImage = (decode: () => Promise<void>) =>
  vi.stubGlobal("Image", class { src = ""; naturalWidth = 90; naturalHeight = 120; decode = decode; });
const photo = { raw: document.createElement("canvas"), light: { hard: [0, 1], soft: [0.1, 0.9] } } as unknown as Photo;

describe("Trial", () => {
  it("shows the still life with the first turn, and tells once when it is gone", async () => {
    stubImage(async () => {});
    const show = vi.fn();
    const trial = new Trial(show);
    trial.start();
    await vi.waitFor(() => expect(show).toHaveBeenCalledOnce());
    expect(show.mock.lastCall![0].size()).toEqual([90, 120]);
    expect(run(trial, 1)).toBe(0);
    expect(trial.shown).toBeGreaterThan(0.9);
    expect(run(trial, 9)).toBe(1);
    expect(trial.resting).toBe(true);
  });

  it("shows their own photo once there is one", () => {
    const show = vi.fn();
    new Trial(show).start(photo);
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ source: photo.raw }), photo.light);
  });

  it("stays away when someone sat down before the still life came", async () => {
    let arrive = () => {};
    stubImage(() => new Promise((done) => (arrive = done)));
    const show = vi.fn();
    const trial = new Trial(show);
    trial.start();
    trial.stop();
    arrive();
    await Promise.resolve();
    await new Promise((done) => setTimeout(done));
    expect(show).not.toHaveBeenCalled();
  });

  it("goes dark again when the still life cannot be loaded", async () => {
    stubImage(async () => Promise.reject(new Error("no")));
    const trial = new Trial(vi.fn());
    trial.start();
    await new Promise((done) => setTimeout(done));
    run(trial, 3);
    expect(trial.resting).toBe(true);
  });
});
