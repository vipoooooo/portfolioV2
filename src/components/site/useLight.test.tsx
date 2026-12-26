import { readFileSync } from "node:fs";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import page from "../../../index.html?raw";
import { setNight } from "../../theme/night";
import { NIGHT_PAGE } from "../../theme/tokens";
import { useLight } from "./useLight";

const root = document.documentElement;
// Vitest leaves out style sheets that are imported.
const styles = readFileSync("src/index.css", "utf8");
const bar = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content;

const Site = () => {
  useLight();
  return null;
};

let still = false;
/** How the browser came to the page. */
const visit = (type: string) =>
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type } as unknown as PerformanceEntry]);

/** Does what index.html does before anything is painted. */
const open = (path: string) => {
  window.history.replaceState(null, "", path);
  document.head.innerHTML = page.match(/<head>([\s\S]*)<\/head>/)![1];
  new Function(page.match(/<script>([\s\S]*?)<\/script>/)![1])();
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  visit("navigate");
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
  still = false;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete root.dataset.light;
  delete root.dataset.opening;
  delete root.dataset.site;
  document.head.innerHTML = "";
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

test("opens dark, but never the old site", () => {
  open("/play");
  expect(root.dataset).toMatchObject({ site: "new", light: "off" });
  expect(bar()).toBe(NIGHT_PAGE);

  delete root.dataset.light;
  open("/legacy/project/smartnas");
  expect(root.dataset.site).toBe("legacy");
  expect(root.dataset.light).toBeUndefined();
  expect(bar()).toBe("");
  expect(document.querySelector('meta[name="color-scheme"]')).toBeNull();
});

test("opens light for someone who turned the light on", () => {
  localStorage.setItem("light", "on");
  open("/play");
  expect(root.dataset.light).toBeUndefined();
  expect(bar()).toBe("");
});

test("plays the opening only for a visit that starts at the top of the home page", () => {
  const plays = (path: string) => {
    delete root.dataset.opening;
    delete root.dataset.light;
    sessionStorage.removeItem("opened");
    open(path);
    // Without the opening it is dark at once.
    expect(root.dataset.light).toBe(root.dataset.opening === "" ? undefined : "off");
    return root.dataset.opening === "";
  };
  expect(plays("/")).toBe(true);
  for (const path of ["/#work", "/play", "/about", "/project/filelog", "/play#badge"]) expect(plays(path)).toBe(false);
  visit("reload");
  expect(plays("/")).toBe(true);
  sessionStorage.setItem("home-scroll", "900");
  expect(plays("/")).toBe(false);
  visit("back_forward");
  sessionStorage.clear();
  expect(plays("/")).toBe(false);
  visit("navigate");
  still = true;
  expect(plays("/")).toBe(false);
});

test("plays the opening once in every tab, and is dark at once after that", () => {
  const load = () => {
    delete root.dataset.opening;
    delete root.dataset.light;
    open("/");
    return [root.dataset.opening, root.dataset.light];
  };
  expect(load()).toEqual(["", undefined]);
  visit("reload");
  expect(load()).toEqual([undefined, "off"]);
  visit("navigate");
  expect(load()).toEqual([undefined, "off"]);
  // A new tab begins with nothing kept.
  sessionStorage.clear();
  expect(load()).toEqual(["", undefined]);
});

test("uses the same dark page everywhere", () => {
  expect(styles).toContain(`--page: ${NIGHT_PAGE};`);
  expect(page).toContain(`"${NIGHT_PAGE}"`);
});

test("keeps the night to the new site", () => {
  const selectors = styles.match(/[^\n]*\[data-light="off"\][^\n]*/g)!;
  expect(selectors).not.toHaveLength(0);
  for (const selector of selectors) expect(selector).toContain('[data-site="new"]');
});

test("colours the browser's bar, and holds other fades while the light changes", () => {
  localStorage.setItem("light", "on");
  open("/play");
  render(<Site />);
  expect(bar()).toBe("");

  act(() => setNight(true));
  expect(bar()).toBe(NIGHT_PAGE);
  expect(root.dataset.turning).toBe("");
  vi.advanceTimersByTime(500);
  expect(root.dataset.turning).toBeUndefined();

  act(() => setNight(false));
  expect(bar()).toBe("");
});
