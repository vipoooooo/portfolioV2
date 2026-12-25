import { describe, expect, it } from "vitest";
import { Run, type News } from "./run";

/** Lets time pass, and gathers what happened. */
const pass = (run: Run, seconds: number) => {
  const news: News[] = [];
  for (let i = 0; i < seconds * 60; i++) news.push(...run.step(1 / 60));
  return news;
};
const pose = (run: Run) => {
  run.ask();
  run.start();
  return pass(run, 30);
};
const choose = (run: Run) => {
  pose(run);
  for (const photo of [5, 0, 2, 3]) run.pick(photo);
  run.style();
};

describe.each([false, true])("a visit, without motion: %s", (still) => {
  it("takes six photos, each after three counts, and then waits", () => {
    const run = new Run(still);
    const news = pose(run);
    expect(news.filter((one) => one === "shoot")).toHaveLength(6);
    expect(news.filter((one) => one === "count")).toHaveLength(18);
    expect(news.filter((one) => one === "thaw")).toHaveLength(6);
    expect(news.at(-1)).toBe("pick");
    expect(run.phase).toBe("picking");
    expect(run.resting).toBe(true);
  });

  it("prints only when four were picked, in the order of the picking", () => {
    const run = new Run(still);
    pose(run);
    for (const photo of [5, 0, 2]) run.pick(photo);
    run.style();
    expect(run.phase).toBe("picking");
    run.pick(3);
    run.pick(1);
    expect(run.picks).toEqual([5, 0, 2, 3]);
    run.pick(0);
    run.pick(1);
    expect(run.picks).toEqual([5, 2, 3, 1]);
    run.style();
    run.print();
    expect(pass(run, 8)).toEqual(["print", "land", "done"]);
    expect(run).toMatchObject({ phase: "done", drop: 1, tilt: 1, printed: 1, stop: 2, resting: true });
  });

  it("can change its mind, and print again", () => {
    const run = new Run(still);
    choose(run);
    run.back();
    expect(run.phase).toBe("picking");
    run.style();
    run.print();
    pass(run, 8);
    run.back();
    expect(run.phase).toBe("styling");
    run.print();
    expect(pass(run, 8)).toContain("done");
  });

  it("sticks the print outside, where it stays for the next visit", () => {
    const run = new Run(still);
    choose(run);
    run.print();
    pass(run, 8);
    run.stick();
    expect(pass(run, 4)).toEqual(["stick"]);
    expect(run).toMatchObject({ phase: "idle", kept: 1, stop: 0, resting: true });
    run.ask();
    run.leave();
    pass(run, 3);
    expect(run.kept).toBe(1);
  });

  it("forgets everything when someone leaves", () => {
    const run = new Run(still);
    run.ask();
    run.start();
    pass(run, 7);
    run.leave();
    expect(pass(run, 5)).toEqual([]);
    expect(run).toMatchObject({ phase: "idle", taken: 0, picks: [], stop: 0, resting: true });
  });
});
