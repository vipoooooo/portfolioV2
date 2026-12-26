import { Vector3 } from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { watchHands } from "./hands";
import { PANELS } from "./places";
import { SIZES } from "./parts";
import { makeView } from "./view";

const [WIDTH, HEIGHT] = [390, 760];
const listeners = { current: new AbortController() };

beforeEach(() => {
  stubBrowser();
  listeners.current = new AbortController();
});
afterEach(() => {
  listeners.current.abort();
  document.body.replaceChildren();
  restoreBrowser();
});

/** A phone: the picture, and the layer over the dial that fingers land on. */
const arrive = () => {
  const [canvas, grip] = [document.createElement("canvas"), document.createElement("span")];
  document.body.append(canvas, grip);
  canvas.setPointerCapture = vi.fn();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: WIDTH, height: HEIGHT }) as DOMRect;
  const { camera, look } = makeView("tall");
  look(WIDTH, HEIGHT, { above: 26, below: 26, aside: 16 }, 0, [0, 0]);
  const told = { press: vi.fn(), release: vi.fn(), turn: vi.fn() };
  const drag = { may: vi.fn((down: number) => down < 0), start: vi.fn(), move: vi.fn(), end: vi.fn() };
  const hands = watchHands({
    canvas, camera, signal: listeners.current.signal, still: true, layout: "tall", alone: true,
    unlock: () => {}, works: () => true, strips: () => [], onStrip: () => {}, wake: () => {}, ...told, drag,
  });
  /** A finger somewhere on the machine. */
  const finger = (kind: string, x: number, y: number, pointerId = 1) => {
    const at = new Vector3(x, y, 0.05).project(camera);
    const place = { clientX: ((at.x + 1) / 2) * WIDTH, clientY: ((1 - at.y) / 2) * HEIGHT };
    return Object.assign(new MouseEvent(kind, { bubbles: true, button: 0, ...place }), { pointerId, pointerType: "touch" }) as unknown as PointerEvent;
  };
  return { ...told, drag, canvas, grip, hands, finger };
};
const { x, y } = PANELS.tall.dials[0];

it("goes on to the next film with a tap, though Safari tells only the layer that the finger is gone", () => {
  const { hands, grip, finger, turn } = arrive();
  hands.grab(finger("pointerdown", x, y));
  grip.dispatchEvent(finger("pointerup", x, y));
  expect(turn).toHaveBeenCalledExactlyOnceWith(1);
});

it("lets go of the dial after a tap, so that everything else still works", () => {
  const { hands, canvas, grip, finger, press, release } = arrive();
  hands.grab(finger("pointerdown", x, y));
  grip.dispatchEvent(finger("pointerup", x, y));
  const [bx, by] = SIZES.tall.button;
  canvas.dispatchEvent(finger("pointerdown", bx, by, 2));
  canvas.dispatchEvent(finger("pointerup", bx, by, 2));
  expect(press).toHaveBeenLastCalledWith("button");
  expect(release).toHaveBeenLastCalledWith("button", true);
});

it.each(["canvas", "grip"] as const)("follows a finger that turns the dial, wherever the browser tells it: %s", (where) => {
  const all = arrive();
  const { hands, finger, turn } = all;
  hands.grab(finger("pointerdown", x + 0.4, y));
  // A quarter turn to the right.
  for (let i = 1; i <= 10; i++) {
    const angle = (-Math.PI / 2) * (i / 10);
    all[where].dispatchEvent(finger("pointermove", x + 0.4 * Math.cos(angle), y + 0.4 * Math.sin(angle)));
  }
  const turned = turn.mock.calls.reduce((sum, [by]) => sum + by, 0);
  expect(turned).toBeGreaterThanOrEqual(2);
  all[where].dispatchEvent(finger("pointerup", x, y - 0.4));
  // It was turned, so letting go is not a tap.
  expect(turn.mock.calls.reduce((sum, [by]) => sum + by, 0)).toBe(turned);
});

it("does not let go when another finger is lifted", () => {
  const { hands, grip, finger, turn, release } = arrive();
  hands.grab(finger("pointerdown", x, y));
  grip.dispatchEvent(finger("pointerup", x, y, 2));
  expect(turn).not.toHaveBeenCalled();
  expect(release).not.toHaveBeenCalled();
});

const [bx, by] = SIZES.tall.button;
it("drags the view, and does not press what the finger landed on", () => {
  const { canvas, finger, drag, release } = arrive();
  canvas.dispatchEvent(finger("pointerdown", bx, by));
  // The finger goes up, which is further along the wall.
  for (const up of [1, 2, 3]) canvas.dispatchEvent(finger("pointermove", bx, by + up));
  expect(release).toHaveBeenCalledExactlyOnceWith("button", false);
  expect(drag.start).toHaveBeenCalledOnce();
  expect(drag.move.mock.lastCall![0]).toBeLessThan(-100);
  canvas.dispatchEvent(finger("pointerup", bx, by + 3));
  expect(drag.end).toHaveBeenCalledOnce();
  expect(release).toHaveBeenCalledOnce();
});

it("lets the page scroll where there is nothing to see, and claims the finger where there is", () => {
  const { canvas, finger } = arrive();
  const move = (dy: number) => {
    canvas.dispatchEvent(finger("pointerdown", 0, 0));
    const start = finger("pointermove", 0, 0);
    const touch = Object.assign(new Event("touchmove", { cancelable: true }), { touches: [{ clientX: start.clientX, clientY: start.clientY + dy }] });
    canvas.dispatchEvent(touch);
    canvas.dispatchEvent(finger("pointerup", 0, 0));
    return touch.defaultPrevented;
  };
  expect(move(12)).toBe(false);
  expect(move(-12)).toBe(true);
});
