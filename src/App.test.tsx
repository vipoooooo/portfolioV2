import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "./App";

vi.mock("./components/site/NewSite", () => ({ default: () => <p>new site</p> }));
vi.mock("./components/booth/PhotoBooth", () => ({ default: () => <p>photo booth</p> }));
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

test.each([["/booth", "photo booth"], ["/booth/", "photo booth"], ["/boothy", "new site"], ["/", "new site"]])("shows at %s only the %s", (path, text) => {
  window.history.replaceState(null, "", path);
  const { container } = render(<App />);

  expect(screen.getByText(text)).toBeTruthy();
  expect(container.textContent).toBe(text);
});
