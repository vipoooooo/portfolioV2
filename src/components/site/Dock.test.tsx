import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Dock from "./Dock";

let time = 0;
const scroll = (to: number) =>
  act(() => {
    Object.assign(window, { scrollY: to });
    window.dispatchEvent(new Event("scroll"));
  });
/** Where the button goes. */
let to = "/about";
const Leave = () => {
  const go = useNavigate();
  return <button type="button" onClick={() => go(to)}>Ask</button>;
};
/** How far down the row has moved, in pixels. */
const moved = () => {
  const { transform } = screen.getByRole("button").parentElement!.style;
  return Number(/translateY\((.+)px\)/.exec(transform)?.[1] ?? 0);
};
/** Without a layout the row is 0 high, so this is only the room below it. */
const GONE = 66;

beforeEach(() => {
  time = 0;
  to = "/about";
  vi.spyOn(performance, "now").mockImplementation(() => time);
  Object.assign(window, { scrollY: 0, innerHeight: 800 });
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(3000);
  render(<MemoryRouter><Dock><Leave /></Dock></MemoryRouter>);
  time = 5000;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("moves as far as the page does, both ways", () => {
  scroll(5);
  expect(moved()).toBe(5);
  scroll(30);
  expect(moved()).toBe(30);
  scroll(22);
  expect(moved()).toBe(22);
});

it("stops once it is out of sight, and comes back from there", () => {
  scroll(900);
  expect(moved()).toBe(GONE);
  scroll(880);
  expect(moved()).toBe(GONE - 20);
  scroll(600);
  expect(moved()).toBe(0);
});

it("is there at the top, and does not mistake a bounce for scrolling", () => {
  [2200, 2260].forEach(scroll);
  expect(moved()).toBe(GONE);
  scroll(2200);
  expect(moved()).toBe(GONE);
  [10, -40, 0].forEach(scroll);
  expect(moved()).toBe(0);
});

it("is there on a new page, wherever that begins", () => {
  scroll(500);
  expect(moved()).toBe(GONE);
  act(() => screen.getByRole("button").click());
  expect(moved()).toBe(0);
  scroll(900);
  expect(moved()).toBe(0);
  time += 1000;
  scroll(910);
  expect(moved()).toBe(10);
});

it("makes room for a link to one thing, until someone scrolls up", () => {
  to = "/play#badge";
  act(() => screen.getByRole("button").click());
  expect(moved()).toBe(GONE);
  scroll(2000);
  time = 9000;
  scroll(1990);
  expect(moved()).toBe(GONE - 10);
  to = "/#work";
  act(() => screen.getByRole("button").click());
  expect(moved()).toBe(0);
});
