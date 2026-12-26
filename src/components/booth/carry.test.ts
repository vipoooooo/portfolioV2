import { expect, it } from "vitest";
import { Carry } from "./carry";

const mouth = { x: -5, y: -3 };
const run = (carry: Carry, seconds: number) => {
  let gone: number | null = null;
  for (let t = 0; t < seconds; t += 1 / 60) gone ??= carry.step(1 / 60, mouth);
  return gone;
};
const take = (still = false) => {
  const carry = new Carry(still);
  carry.take(1, { x: 4, y: 0 });
  run(carry, 1);
  return carry;
};

it("comes along with the hand, and the can comes up", () => {
  const carry = take();
  expect(carry).toMatchObject({ slot: 1, way: 1, over: false, up: 1, lid: 0 });
  carry.move({ x: 1, y: 2 }, mouth);
  run(carry, 0.5);
  expect([carry.x, carry.y]).toEqual([1, 2]);
});

it("goes home when it is let go anywhere else, and the can goes away", () => {
  const carry = take();
  carry.move({ x: 0, y: 1 }, mouth);
  run(carry, 0.5);
  carry.drop(mouth);
  expect(run(carry, 2)).toBeNull();
  expect(carry).toMatchObject({ slot: null, up: 0, resting: true });
});

it.each([false, true])("is gone after it was dropped in the can, without motion: %s", (still) => {
  const carry = take(still);
  carry.move({ x: -4.6, y: -1 }, mouth);
  expect(carry.over).toBe(true);
  run(carry, 0.3);
  expect(carry.lid).toBeGreaterThan(0.9);
  carry.drop(mouth);
  expect(run(carry, 1)).toBe(1);
  run(carry, 2);
  expect(carry).toMatchObject({ slot: null, up: 0, lid: 0, resting: true });
});

it("also flies in when it is thrown", () => {
  const carry = take();
  for (let x = 4; x > -2; x -= 0.5) {
    carry.move({ x, y: -1 }, mouth);
    carry.step(1 / 60, mouth);
  }
  expect(carry.over).toBe(false);
  carry.drop(mouth);
  expect(run(carry, 1)).toBe(1);
});

it("does not throw anything away when the hand is taken off by something else", () => {
  const carry = take();
  carry.move({ x: -5, y: -1 }, mouth);
  carry.drop(mouth, false);
  expect(run(carry, 2)).toBeNull();
  expect(carry.resting).toBe(true);
});

it("shines on the one that is pointed at, until it is taken", () => {
  const carry = new Carry();
  carry.pointed = 2;
  run(carry, 0.6);
  expect(carry.glow).toEqual([0, 0, 1]);
  carry.take(2, { x: 0, y: 0 });
  run(carry, 0.6);
  expect(carry.glow).toEqual([0, 0, 0]);
});
