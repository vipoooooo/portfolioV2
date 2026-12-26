import { expect, it } from "vitest";
import { Controls, NOTCH } from "./controls";
import { FILMS } from "./films";

const rest = (controls: Controls) => {
  for (let i = 0; i < 200 && !controls.resting; i++) controls.step(1 / 60);
  expect(controls.resting).toBe(true);
};

it("turns on and on, and always knows its film", () => {
  const controls = new Controls(8);
  controls.turn(3);
  expect(controls.film).toBe(1);
  controls.turn(-2);
  expect(controls.film).toBe(FILMS.length - 1);
  rest(controls);
  expect(controls.knob).toBeCloseTo(9 * NOTCH);
});

it("only lights the key for saving while there is something to save", () => {
  const controls = new Controls(0);
  const seen = [false, true, false].map((save) => {
    controls.light(save);
    rest(controls);
    return controls.save;
  });
  expect(seen).toEqual([0, 1, 0]);
});

it("sinks in under a finger, and comes back", () => {
  const controls = new Controls(0);
  controls.held = "save";
  expect(controls.resting).toBe(false);
  controls.step(1 / 60);
  expect(controls.pushed.save).toBeGreaterThan(0.4);
  rest(controls);
  expect(controls.pushed.save).toBe(1);
  controls.held = null;
  rest(controls);
  expect(controls.pushed.save).toBe(0);
});
