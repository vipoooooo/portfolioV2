import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "./App";

vi.mock("./components/site/NewSite", () => ({ default: () => <p>new site</p> }));
vi.mock("./legacy/LegacyApp", () => ({ default: () => <p>old site</p> }));

const counter = () =>
  document.head.querySelector('script[src*="insights"], script[src*="vercel-scripts"]');

beforeEach(() => {
  counter()?.remove();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  window.history.replaceState(null, "", "/");
});

test.each(["/", "/legacy"])("counts visits to %s on the live site", async (path) => {
  vi.stubEnv("PROD", true);
  window.history.replaceState(null, "", path);
  render(<App />);

  await waitFor(() =>
    expect(counter()?.getAttribute("src")).toBe("/_vercel/insights/script.js")
  );
});

test("does not count visits while developing", () => {
  vi.stubEnv("PROD", false);
  render(<App />);

  expect(counter()).toBeNull();
});
