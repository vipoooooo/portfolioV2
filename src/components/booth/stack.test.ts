import { expect, it } from "vitest";
import { SIZES } from "./parts";
import { HOLDS, Stack } from "./stack";
import { STRIP } from "./strip";

const rest = (stack: Stack) => {
  for (let i = 0; i < 400 && !stack.resting; i++) stack.step(1 / 60);
  expect(stack.resting).toBe(true);
};
/** One more strip that falls and stands. */
const print = (stack: Stack) => {
  const slot = stack.add();
  stack.follow(0.5, 0);
  stack.land();
  rest(stack);
  return slot;
};
const depths = (stack: Stack) => stack.papers.filter(({ drop }) => drop > 0).map(({ depth }) => depth).sort();

it("keeps what was printed, with the newest in front", () => {
  const stack = new Stack();
  expect(stack.front).toBeNull();
  const slots = [print(stack), print(stack), print(stack)];
  expect(new Set(slots).size).toBe(HOLDS);
  expect(stack.order).toEqual([...slots].reverse());
  expect(depths(stack)).toEqual([0, 1, 2]);
});

it("makes room for a new one by letting go of the oldest", () => {
  const stack = new Stack();
  const [oldest, , newest] = [print(stack), print(stack), print(stack)];
  // Whatever was looked at last, age decides.
  stack.pick(oldest);
  rest(stack);
  expect(stack.add()).toBe(oldest);
  expect(stack.order).toHaveLength(HOLDS);
  expect(stack.order[0]).toBe(oldest);
  expect(stack.order).toContain(newest);
});

it("brings the one that was picked to the front, out of the others and back in", () => {
  const stack = new Stack();
  const [first, second] = [print(stack), print(stack)];
  expect(stack.pick(second)).toBe(false);
  expect(stack.pick(first)).toBe(true);
  expect(stack.front).toBe(first);
  let highest = 0;
  for (let i = 0; i < 60; i++) {
    stack.step(1 / 60);
    highest = Math.max(highest, stack.papers[first].lift);
  }
  expect(highest).toBeGreaterThan(0.2);
  rest(stack);
  expect(stack.papers[first]).toMatchObject({ lift: 0, depth: 0 });
  expect(stack.papers[second].depth).toBe(1);
});

it("is simply there for people who asked for less motion", () => {
  const stack = new Stack(true);
  const first = print(stack);
  print(stack);
  stack.pick(first);
  stack.step(1 / 60);
  expect(stack.resting).toBe(true);
  expect(stack.papers[first].lift).toBe(0);
});

it("pulls the oldest one out before the next one comes, but only when the tray is full", () => {
  const stack = new Stack();
  const oldest = print(stack);
  print(stack);
  stack.makeRoom();
  expect(stack.resting).toBe(true);
  print(stack);
  stack.makeRoom();
  rest(stack);
  expect(stack.order).toHaveLength(2);
  expect(stack.papers[oldest].drop).toBe(0);
  expect(stack.add()).toBe(oldest);
});

it("always shows a part of each, whichever was picked", () => {
  const stack = new Stack();
  const all = [print(stack), print(stack), print(stack)];
  for (const slot of [all[0], all[1], all[0], all[2]]) {
    stack.pick(slot);
    rest(stack);
    // What stands further back is further to the left, so nothing hides it.
    const xs = stack.order.map((one) => stack.papers[one].x);
    expect(xs).toEqual([...xs].sort((a, b) => b - a));
  }
});

it("fits in the mouth of the tray, however many there are, and shows some of each", () => {
  const stack = new Stack();
  for (let count = 1; count <= HOLDS; count++) {
    print(stack);
    const seen = stack.order.map((slot) => stack.papers[slot]);
    for (const { mouth } of Object.values(SIZES))
      for (const { x, lean } of seen) {
        const half = (STRIP.width * Math.cos(lean) + STRIP.length * Math.abs(Math.sin(lean))) / 2;
        expect(Math.abs(x) + half).toBeLessThan(mouth[0] / 2);
      }
    // The upper end is what a finger finds.
    const tops = seen.map(({ x, lean }) => x - (STRIP.length / 2) * Math.sin(lean)).sort((a, b) => a - b);
    tops.slice(1).forEach((top, i) => expect(top - tops[i]).toBeGreaterThan(0.3));
  }
});
