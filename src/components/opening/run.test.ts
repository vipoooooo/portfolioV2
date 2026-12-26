import { describe, expect, it } from "vitest";
import { LONG, makeRun, type News, type Phase } from "./run";

const start = () => {
  const news: News[] = [];
  const run = makeRun((one) => news.push(one));
  /** Goes on for a while, in steps as long as a picture. */
  const go = (seconds: number, landed = false) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) run.step(1 / 60, landed);
  };
  return { run, news, go };
};

describe("the opening", () => {
  it("waits for the dark, and then brings the lamp, the page and the card, in this order", () => {
    const { run, news, go } = start();
    go(3);
    expect([run.phase, run.lamp, news.length]).toEqual(["wait", 0, 0]);
    run.begin();
    const phases: Phase[] = [];
    for (let i = 0; i < 240; i++) {
      run.step(1 / 60, false);
      if (phases[phases.length - 1] !== run.phase) phases.push(run.phase);
      // The light is there before anything that it shines on.
      if (!news.length) expect(run.phase).toBe("lamp");
    }
    expect(phases).toEqual(["lamp", "fall", "there"]);
    expect(news).toEqual(["words", "drop", "there"]);
    expect(run.lamp).toBe(1);
  });

  it("is quick: the page comes within a third of a second, and the card within one", () => {
    const { run, news, go } = start();
    run.begin();
    go(0.33);
    expect(news).toEqual(["words"]);
    go(0.67);
    expect(news).toEqual(["words", "drop"]);
    go(0.05, true);
    expect(run.phase).toBe("there");
  });

  it("needs no lamp by day", () => {
    const { run, news, go } = start();
    run.begin(false);
    expect([run.lamp, news]).toEqual([1, ["words"]]);
    go(LONG.drop - LONG.words + 0.05);
    expect(news).toEqual(["words", "drop"]);
  });

  it.each([0, 0.2, 0.5, 1.2, 3])("can be hurried after %s seconds, and still tells everything once", (after) => {
    const { run, news, go } = start();
    run.begin();
    go(after);
    run.hurry();
    expect(news).toContain("words");
    expect(news).toContain("drop");
    go(2);
    run.hurry();
    go(2);
    expect(news).toEqual(["words", "drop", "there"]);
    expect([run.phase, run.lamp]).toEqual(["there", 1]);
  });
});
