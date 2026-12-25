import { beforeEach, describe, expect, it } from "vitest";
import { FIRST } from "./design";
import { Works, type News } from "./works";

let works: Works;
let news: News[];
const run = (seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) news.push(...works.step(1 / 60));
};
const heard = (kind: News) => news.filter((one) => one === kind).length;

beforeEach(() => {
  works = new Works(FIRST);
  news = [];
});

describe("the button", () => {
  it("goes down while it is held, and stays there", () => {
    works.press();
    run(1);
    expect(works.down).toBeCloseTo(1, 1);
    expect(heard("press")).toBe(1);
    expect(heard("release")).toBe(0);
  });

  it("springs up past its place, by as much as the bounce says", () => {
    const highest = (bounce: number) => {
      works = new Works({ ...FIRST, bounce });
      works.press();
      run(0.4);
      works.release();
      let top = 0;
      for (let i = 0; i < 240; i++) {
        works.step(1 / 60);
        top = Math.min(top, works.down);
      }
      expect(works.down).toBeCloseTo(0, 2);
      return -top;
    };
    expect(highest(0)).toBeLessThan(0.01);
    expect(highest(0.6)).toBeGreaterThan(0.15);
    expect(highest(0.8)).toBeGreaterThan(highest(0.6));
  });

  it("goes all the way down for the quickest tap", () => {
    works.press();
    works.release();
    let lowest = 0;
    for (let i = 0; i < 30; i++) {
      news.push(...works.step(1 / 60));
      lowest = Math.max(lowest, works.down);
    }
    expect(lowest).toBeGreaterThan(0.9);
    expect(heard("release")).toBe(1);
  });

  it("comes up without a sound when the finger slides off", () => {
    works.press();
    run(0.2);
    works.release(false);
    run(1);
    expect(heard("release")).toBe(0);
    expect(works.down).toBeCloseTo(0, 1);
  });
});

describe("the knobs", () => {
  it("change the button at once, and click at every mark", () => {
    works.set("round", 0);
    expect(works.design.round).toBe(0);
    expect(works.setting).toBe("round");
    news.push(...works.step(1 / 60));
    expect(heard("tick")).toBe(1);
    works.set("round", 0.01);
    news.push(...works.step(1 / 60));
    expect(heard("tick")).toBe(1);
    run(0.6);
    expect(works.shape.round).toBeCloseTo(0.01, 2);
    expect(works.turned.round).toBeCloseTo(0.01, 2);
  });

  it("never go past their ends", () => {
    works.set("size", 900);
    expect(works.design.size).toBe(64);
    works.set("colour", -3);
    expect(works.design.colour).toBe(0);
  });
});

describe("the paper", () => {
  it("prints anew, a moment after the last change", () => {
    run(3);
    expect(news).toEqual([]);
    works.set("size", 40);
    run(0.3);
    expect(heard("tear")).toBe(0);
    works.set("size", 44);
    run(3);
    expect(heard("tear")).toBe(1);
    expect(heard("paper")).toBe(1);
    expect(works.out).toBe(1);
    expect(works.gone).toBe(0);
  });

  it("waits while a knob is still held", () => {
    works.holding = true;
    works.set("size", 40);
    run(3);
    expect(heard("paper")).toBe(0);
    works.holding = false;
    run(3);
    expect(heard("paper")).toBe(1);
  });

  it("says nothing new when everything is back as it was", () => {
    works.set("size", 40);
    works.set("size", FIRST.size);
    run(3);
    expect(heard("paper")).toBe(0);
  });

  it("is taken along when someone copies the code", () => {
    works.take();
    run(3);
    expect(heard("tear")).toBe(1);
    expect(works.out).toBe(1);
  });
});

it("rests once nothing moves any more", () => {
  expect(works.resting).toBe(true);
  works.press();
  works.release();
  run(0.1);
  expect(works.resting).toBe(false);
  works.choose("wood");
  run(6);
  expect(works.resting).toBe(true);
  expect(works.chosen.wood).toBe(1);
  expect(works.chosen.pop).toBe(0);
});
