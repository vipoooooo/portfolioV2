import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import NewSite from "../components/site/NewSite";
import { getProject } from "../data/portfolio.data";
import { restoreBrowser, stubBrowser } from "../test/browser";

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

describe("ProjectPage", () => {
  it("shows every section and links to the next project", () => {
    open("/project/filelog");
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(
      getProject("filelog")!.sections.map((section) => section.title)
    );
    expect(
      screen.getByRole("link", { name: /Next project/ }).getAttribute("href")
    ).toBe("/project/smartnas");
  });

  it("scrolls to a section from the rail", async () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.querySelector("h2")!.textContent!);
    };
    open("/project/smartnas");
    await userEvent.click(screen.getByRole("button", { name: "Screens" }));
    expect(scrolled).toEqual(["One system, every corner of the app"]);
  });
});
