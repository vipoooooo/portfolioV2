import { beforeEach, describe, expect, it } from "vitest";
import { FIRST, isOver, PARKED, partAt, radiusAt, swingFor } from "./arm";
import { Machine, type Event } from "./machine";

let machine: Machine;
const run = (seconds: number) => {
  const heard: Event[] = [];
  for (let i = 0; i < seconds * 60; i++) heard.push(...machine.step(1 / 60));
  return heard;
};

beforeEach(() => {
  machine = new Machine();
});

describe("playing a record", () => {
  it("does nothing without a record", () => {
    machine.play();
    expect(run(2)).toEqual([]);
    expect(machine.running).toBe(false);
  });

  it("starts the motor, brings the arm over and drops the needle", () => {
    machine.put(0);
    machine.play();
    expect(run(2.5)).toEqual(["start", "drop"]);
    expect(machine.playing).toBe(true);
    expect(machine.rate).toBeCloseTo(1, 3);
    expect(machine.seconds).toBeGreaterThan(0.5);
  });

  it("moves the needle inwards with the song", () => {
    machine.put(0, 30);
    machine.play();
    run(3);
    const before = machine.swing;
    run(10);
    expect(machine.swing).toBeGreaterThan(before);
    expect(partAt(machine.swing)).toBeCloseTo(machine.seconds / 30, 3);
  });

  it("slows down to a halt, and carries on from there", () => {
    machine.put(0);
    machine.play();
    run(4);
    machine.pause();
    run(0.4);
    expect(machine.rate).toBeGreaterThan(0.2);
    expect(machine.rate).toBeLessThan(0.9);
    run(2);
    expect(machine.rate).toBe(0);
    expect(machine.resting).toBe(true);
    const at = machine.seconds;
    machine.play();
    run(1);
    expect(machine.seconds).toBeGreaterThan(at);
    expect(machine.seconds).toBeLessThan(at + 1.1);
  });

  it("brings the arm home at the end of the song", () => {
    machine.put(0, 5);
    machine.play();
    expect(run(9)).toEqual(["start", "drop", "end", "lift", "brake", "park"]);
    expect(machine.swing).toBe(PARKED);
    expect(machine.resting).toBe(true);
    machine.play();
    run(2.5);
    expect(machine.seconds).toBeLessThan(1.5);
  });

  it("runs a third faster at 45", () => {
    machine.put(0);
    machine.setSpeed(45);
    machine.play();
    run(3);
    expect(machine.rate).toBeCloseTo(1.35, 2);
  });
});

describe("the arm in a hand", () => {
  it("plays from where it is dropped, and starts the motor for that", () => {
    machine.put(0, 30);
    machine.takeArm();
    machine.moveArm(swingFor(0.5));
    run(0.8);
    expect(machine.playing).toBe(false);
    machine.letArmGo();
    run(1);
    expect(machine.running).toBe(true);
    expect(machine.seconds / 30).toBeGreaterThan(0.48);
    expect(machine.seconds / 30).toBeLessThan(0.56);
  });

  it("goes home when dropped beside the record, and stops", () => {
    machine.put(0);
    machine.play();
    run(3);
    machine.takeArm();
    machine.moveArm(PARKED + 0.1);
    run(0.6);
    machine.letArmGo();
    expect(run(3)).toContain("park");
    expect(machine.swing).toBe(PARKED);
    expect(machine.running).toBe(false);
  });

  it("never scrapes over an empty platter", () => {
    machine.takeArm();
    machine.moveArm(swingFor(0.5));
    run(0.6);
    machine.letArmGo();
    run(3);
    expect(machine.swing).toBe(PARKED);
  });

  it("lands on the lead-in when dropped on the rim", () => {
    machine.put(0);
    machine.takeArm();
    machine.moveArm(FIRST - 0.015);
    run(0.6);
    expect(isOver(machine.swing)).toBe(true);
    machine.letArmGo();
    run(1);
    expect(radiusAt(machine.swing)).toBeLessThan(1.446);
    expect(machine.seconds).toBeLessThan(1);
  });
});

describe("the record in a hand", () => {
  beforeEach(() => {
    machine.put(0, 30);
    machine.seek(0.5);
    run(3);
  });

  it("plays backwards when it is turned backwards", () => {
    const before = machine.seconds;
    machine.takeDisc();
    for (let i = 0; i < 30; i++) {
      machine.turnDisc(-0.1, 1 / 60);
      machine.step(1 / 60);
    }
    expect(machine.rate).toBeLessThan(-1);
    expect(machine.seconds).toBeLessThan(before);
    // The platter below keeps going.
    expect(machine.platter.rate).toBeCloseTo(1, 3);
  });

  it("catches up with the platter when it is let go", () => {
    machine.takeDisc();
    run(0.5);
    expect(machine.rate).toBe(0);
    machine.letDiscGo();
    run(0.6);
    expect(machine.rate).toBeCloseTo(1, 2);
  });

  it("does not run off either end", () => {
    machine.takeDisc();
    for (let i = 0; i < 600; i++) {
      machine.turnDisc(-9, 1 / 60);
      machine.step(1 / 60);
    }
    expect(machine.seconds).toBe(0);
    for (let i = 0; i < 1200; i++) {
      machine.turnDisc(9, 1 / 60);
      machine.step(1 / 60);
    }
    expect(machine.seconds).toBe(30);
    machine.letDiscGo();
    expect(run(3)).toContain("park");
  });
});

it("goes straight to the end result without motion", () => {
  machine.put(0);
  machine.play();
  expect(machine.finish()).toEqual(["start", "drop"]);
  expect(machine.playing).toBe(true);
});

it("trusts the sound about where the song is", () => {
  machine.put(0);
  machine.play();
  run(3);
  machine.hearAt(12);
  expect(machine.seconds).toBe(12);
});
