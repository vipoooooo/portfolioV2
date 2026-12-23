import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import NewSite from "../components/site/NewSite";
import { restoreBrowser, stubBrowser } from "../test/browser";

beforeEach(() => {
  stubBrowser();
  render(
    <MemoryRouter initialEntries={["/"]}>
      <NewSite />
    </MemoryRouter>
  );
});

afterEach(() => {
  cleanup();
  restoreBrowser();
});

const projectLinks = () =>
  screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("href")?.startsWith("/project/"));

describe("WorkPage", () => {
  it("shows the three projects and links to them", () => {
    expect(projectLinks().map((link) => link.getAttribute("href"))).toEqual([
      "/project/smartnas",
      "/project/eccc-website",
      "/project/filelog",
    ]);
  });

  it("shows ABA Bank last, without a link", () => {
    const tile = screen.getByText("Working here now").closest("section")!;
    expect(tile.textContent).toContain("ABA Bank");
    expect(tile.textContent).toContain("Coming soon");
    expect(tile.querySelector("a, button")).toBeNull();
    expect(tile.closest("a, button")).toBeNull();
    const last = projectLinks().at(-1)!;
    expect(
      last.compareDocumentPosition(tile) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("shows no status tag on the Filelog tile", () => {
    const tile = document.querySelector('[data-flight-box="filelog"]');
    expect(tile?.textContent).toBe("");
  });

  it("uses one background for every tile but SmartNas, which is black", () => {
    const boxes = [
      ...document.querySelectorAll<HTMLElement>("[data-flight-box]"),
    ];
    const backgrounds = boxes.map((box) => [
      box.dataset.flightBox,
      // jsdom leaves the variable in place, so its value is read from the rule.
      getComputedStyle(box).getPropertyValue("--backdrop").trim() || "base",
    ]);
    expect(Object.fromEntries(backgrounds)).toEqual({
      smartnas: "#000000",
      "eccc-website": "base",
      filelog: "base",
    });
  });
});
