import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isPart, topOf } from "./parts";

beforeEach(() => {
  document.body.innerHTML = '<section id="work"></section><section id="play"></section><div id="badge"></div>';
  vi.stubGlobal("scrollY", 100);
  document.getElementById("work")!.getBoundingClientRect = () => new DOMRect(0, 800, 800, 900);
  document.getElementById("play")!.getBoundingClientRect = () => new DOMRect(0, 1900, 800, 900);
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

it("knows a link to a part from a link to one thing in it", () => {
  expect(isPart("#work")).toBe(true);
  expect(isPart("#badge")).toBe(false);
  expect(isPart("")).toBe(false);
});

it("starts the home page at the opening, and the work at its own link", () => {
  expect(topOf("/")).toBe(0);
  expect(topOf("/", "#work")).toBe(900);
  expect(topOf("/play")).toBe(2000);
  expect(topOf("/play", "#badge")).toBe(2000);
  expect(topOf("/project/filelog", "#work")).toBe(0);
});
