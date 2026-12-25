import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import NewSite from "./NewSite";
import { restoreBrowser, stubBrowser } from "../../test/browser";

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <NewSite />
    </MemoryRouter>
  );

beforeEach(() => stubBrowser());

afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("SiteLayout", () => {
  it("marks the current page in the rail", () => {
    open("/about");
    expect(
      screen.getByRole("link", { name: "About" }).getAttribute("aria-current")
    ).toBe("page");
    expect(
      screen.getByRole("link", { name: "Play" }).getAttribute("aria-current")
    ).toBeNull();
  });

  it.each(["/", "/about", "/project/smartnas"])(
    "has a light switch right after the name on %s",
    (path) => {
      open(path);
      const light = screen.getByRole("switch", { name: "Light" });
      // Not in the list of links, where the pill would count it.
      expect(light.closest("nav")).toBeNull();
      const home = screen.getByRole("link", { name: "Viphou" });
      expect(home.nextElementSibling).toBe(light);
    }
  );

  it("still says whose site it is where only the face fits", () => {
    open("/about");
    const home = screen.getByRole("link", { name: "Viphou" });
    expect(home.getAttribute("href")).toBe("/");
  });

  it("links to the legacy site", () => {
    open("/about");
    const links = screen.getAllByRole("link", { name: "Legacy version" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      links.map(() => "/legacy")
    );
  });

  it("shows a not found page for unknown addresses", () => {
    open("/nope");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Page not found"
    );
    expect(document.title).toBe("Page not found | Viphou Chhun");
  });

  it("does not reveal billzone", () => {
    const { container } = open("/project/billzone");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Page not found"
    );
    expect(container.textContent).not.toMatch(/billzone/i);
  });
});
