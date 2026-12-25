import { describe, expect, it, vi } from "vitest";
import { LONG, makeRun, type News, type Phase } from "./run";

const start = () => {
  const news: News[] = [];
  const run = makeRun((one) => news.push(one));
  /** Goes on for a while, in steps as long as a picture. */
  const go = (seconds: number, landed = false, each: () => void = () => {}) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      run.step(1 / 60, landed);
      each();
    }
  };
  return { run, news, go };
};

describe("the opening", () => {
  it("waits for the dark, and then goes from the lamp to the card to the way back", () => {
    const { run, news, go } = start();
    go(3);
    expect([run.phase, run.lamp, run.close]).toEqual(["wait", 0, 1]);
    run.begin();
    const phases: Phase[] = [];
    let landed = false;
    for (let i = 0; i < 360; i++) {
      run.step(1 / 60, landed);
      if (phases[phases.length - 1] !== run.phase) phases.push(run.phase);
      if (run.phase === "fall" && news.includes("drop")) landed = true;
    }
    expect(phases).toEqual(["lamp", "fall", "look", "back", "there"]);
    expect(news).toEqual(["drop", "words", "there"]);
    expect([run.lamp, run.close]).toEqual([1, 0]);
  });

  it("needs no lamp by day", () => {
    const { run, news } = start();
    run.begin(false);
    expect([run.phase, run.lamp]).toEqual(["fall", 1]);
    expect(news).toEqual(["drop"]);
  });

  it("only ever moves away from the card, and gets there softly", () => {
    const { run, go } = start();
    run.begin();
    const seen: number[] = [];
    go(4, true, () => seen.push(run.close));
    const steps = seen.slice(1).map((close, i) => seen[i] - close);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    // No sudden jump anywhere: the whole way takes more than eighty pictures.
    expect(Math.max(...steps)).toBeLessThan(0.05);
  });

  it("does not wait forever for a card that never comes to rest", () => {
    const { run, go } = start();
    run.begin();
    go(LONG.lamp + 1.5 + LONG.look + LONG.back + 0.2, false);
    expect(run.phase).toBe("there");
  });

  it.each([0, 0.3, 0.8, 1.3, 2.2])("can be hurried after %s seconds, and still ends the same", (after) => {
    const { run, news, go } = start();
    run.begin();
    go(after, true);
    const [before, lamp] = [run.close, run.lamp];
    run.hurry();
    // The rest of the page is there at once, and the picture does not jump.
    expect(news).toContain("words");
    expect(news).toContain("drop");
    expect([run.close, run.lamp]).toEqual([before, lamp]);
    go(LONG.hurry + 0.1);
    expect([run.phase, run.close]).toEqual(["there", 0]);
    expect(news.filter((one) => one === "drop")).toHaveLength(1);
    expect(news.filter((one) => one === "words")).toHaveLength(1);
    run.hurry();
    go(1);
    expect(news.filter((one) => one === "there")).toHaveLength(1);
  });

  it("can be hurried before the scene is even ready", () => {
    const tell = vi.fn();
    const run = makeRun(tell);
    run.hurry();
    expect(tell.mock.calls.flat()).toEqual(["words", "drop"]);
  });
});
