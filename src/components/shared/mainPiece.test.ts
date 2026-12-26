import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { Evening } from "./evening";
import { lightMain } from "./mainPiece";

/** Three cards below each other, 600 high, in a window of 768. */
let scrolled = 0;
let stops: (() => void)[] = [];
const cards = () =>
  [0, 1, 2].map((i) => {
    const piece = document.createElement("canvas");
    piece.getBoundingClientRect = () => new DOMRect(0, 1000 + i * 624 - scrolled, 800, 600);
    const evening = new Evening(true, true);
    const changed = vi.fn();
    stops.push(lightMain(piece, evening, changed));
    return { evening, changed };
  });
const scroll = async (to: number) => {
  scrolled = to;
  window.dispatchEvent(new Event("scroll"));
  await vi.advanceTimersByTimeAsync(20);
};

beforeEach(() => {
  vi.useFakeTimers();
  stubBrowser();
  scrolled = 0;
});
afterEach(() => {
  stops.forEach((stop) => stop());
  stops = [];
  vi.useRealTimers();
  restoreBrowser();
});

it("lights only the piece that fills most of the window", async () => {
  const all = cards();
  const lit = () => all.map(({ evening }) => evening.lamp > 0.5);
  expect(lit()).toEqual([false, false, false]);
  await scroll(900);
  expect(lit()).toEqual([true, false, false]);
  await scroll(1550);
  expect(lit()).toEqual([false, true, false]);
  expect(all[0].changed).toHaveBeenCalledTimes(2);
  await scroll(2200);
  expect(lit()).toEqual([false, false, true]);
});

it("does not go back and forth where two show about as much", async () => {
  const all = cards();
  const half = 1000 + 612 - 384;
  await scroll(half - 5);
  await scroll(half + 5);
  expect(all[0].evening.lamp).toBe(1);
  await scroll(half - 5);
  expect(all[0].changed).toHaveBeenCalledTimes(1);
});
