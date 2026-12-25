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

  it("begins with a heading above the first project", () => {
    const heading = screen.getByRole("heading", { level: 2, name: /Take a look around/ });
    expect(
      heading.compareDocumentPosition(projectLinks()[0]) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("has no block for work that cannot be shown", () => {
    expect(screen.queryByText("Coming soon")).toBeNull();
  });

  it("says who this is and how to reach them before Play begins", () => {
    const strip = screen.getByRole("region", { name: "The short version" });
    expect(strip.closest("#work")).toBeTruthy();
    expect(strip.textContent).toContain("ABA Bank");
    const links = [...strip.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual([expect.stringMatching(/^mailto:/), "/about"]);
  });

  it("shows no status tag on the Filelog tile", () => {
    const tile = document.querySelector('[data-flight-box="filelog"]');
    expect(tile?.textContent).toBe("");
  });

  it("puts every project before the same background, by day and at night", () => {
    const boxes = [
      ...document.querySelectorAll<HTMLElement>("[data-flight-box]"),
    ];
    expect(boxes).toHaveLength(3);
    for (const box of boxes)
      // jsdom leaves the variable in place.
      expect(getComputedStyle(box).background).toBe("var(--base)");
    // Its own picture has none, or it would stay light in the dark.
    const picture = boxes.at(-1)!.querySelector("img")!;
    expect(picture.getAttribute("src")).toBe("/work/final.webp");
  });
});
