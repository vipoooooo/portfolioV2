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

  it("begins with words, then the card, and then the projects", () => {
    const heading = screen.getByRole("heading", { level: 1, name: /Take a look around/ });
    const order = [heading, document.querySelector("#work canvas")!, projectLinks()[0]];
    for (const [i, one] of order.slice(1).entries())
      expect(order[i].compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("has no block for work that cannot be shown", () => {
    expect(screen.queryByText("Coming soon")).toBeNull();
  });

  it("says who this is and how to reach them right at the top", () => {
    const words = document.querySelector("#work [data-intro]")!;
    expect(words.textContent).toMatch(/I’m Viphou, a UXUI designer.*ABA Bank/);
    const links = [...words.querySelectorAll("a")].map((a) => a.getAttribute("href"));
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
