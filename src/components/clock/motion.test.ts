import { describe, expect, it } from "vitest";
import { Motion } from "./motion";

const NOW = { hour: 0.6, minute: 0.05, second: 0.9 };
const run = (motion: Motion, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) motion.step(1 / 60);
};

describe("how the clock moves", () => {
  it("starts at eight past ten and runs to the time that it is", () => {
    const motion = new Motion();
    expect(motion.hands(NOW).minute % 1).toBeCloseTo(8.4 / 60);
    run(motion, 1.5);
    expect(motion.hands(NOW)).toEqual(NOW);
    expect(motion.resting).toBe(true);
  });

  it("follows a finger, never all the way around, and turns back", () => {
    const motion = new Motion();
    run(motion, 1.5);
    motion.hold();
    motion.drag(60);
    expect(motion.turn).toBeGreaterThan(0.3);
    motion.drag(5000);
    expect(motion.turn).toBeLessThanOrEqual(0.85);
    motion.release();
    expect(motion.resting).toBe(false);
    run(motion, 2);
    expect(motion.turn).toBe(0);
    expect(motion.resting).toBe(true);
  });

  it("looks a little after the mouse", () => {
    const motion = new Motion();
    motion.look(1);
    run(motion, 2);
    expect(motion.turn).toBeCloseTo(0.1);
    motion.look(0);
    run(motion, 2);
    expect(motion.turn).toBe(0);
  });

  it("simply tells the time for people who asked for less motion", () => {
    const motion = new Motion(true);
    expect(motion.hands(NOW)).toEqual(NOW);
    motion.look(1);
    motion.step(0.1);
    expect(motion.turn).toBe(0);
    motion.hold();
    motion.drag(50);
    expect(motion.turn).toBeGreaterThan(0.2);
    motion.release();
    expect(motion.turn).toBe(0);
  });
});
