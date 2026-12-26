import { existsSync } from "node:fs";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { education, jobs } from "../data/portfolio.data";
import { restoreBrowser, stubBrowser } from "../test/browser";
import AboutPage from "./AboutPage";

beforeEach(() => stubBrowser());
afterEach(() => {
  cleanup();
  restoreBrowser();
});

const rows = (name: string) =>
  within(screen.getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

describe("AboutPage", () => {
  it("lists every job, newest first, starting out at Edemy", () => {
    render(<AboutPage />);
    const jobs = rows("Work");
    expect(jobs).toHaveLength(5);
    expect(jobs[0]).toContain("ABA Bank");
    expect(jobs[4]).toMatch(/Jan to Sep 2021.*Edemy.*UX\/UI designer/);
  });

  it("shows the master's degree Viphou is studying for", () => {
    render(<AboutPage />);
    expect(rows("Education")).toEqual([
      expect.stringMatching(
        /Since Mar 2026.*National University of Management.*Global Innovation Management/
      ),
    ]);
  });

  it("links every job and the university to their websites, in a new tab", () => {
    render(<AboutPage />);
    for (const { where, site } of [...jobs, ...education]) {
      const link = screen.getByRole<HTMLAnchorElement>("link", { name: where });
      expect(link.href).toBe(site?.href);
      expect(link.target).toBe("_blank");
      expect(existsSync(`public${site?.logo}`)).toBe(true);
    }
  });

  it("ends with the clock beside the ways to say hi", () => {
    render(<AboutPage />);
    const foot = screen.getByRole("heading", { name: "Say hi" }).parentElement!.parentElement!;
    expect(within(foot).getByRole("link", { name: "Email me" })).toBeTruthy();
    expect(within(foot).getByRole("img", { name: /table clock/ })).toBeTruthy();
    expect(foot.textContent).toContain("Phnom Penh");
  });

  it("turns the mouse into the logo of the row it is over", () => {
    render(<AboutPage />);
    const shown = () => document.querySelector("[data-on] img")?.getAttribute("src");
    const list = screen.getByRole("list", { name: "Work" });
    const [aba, smart] = within(list).getAllByRole("listitem");
    expect(shown()).toBeUndefined();
    fireEvent.pointerMove(aba, { pointerType: "mouse" });
    expect(shown()).toBe("/company/aba.svg");
    fireEvent.pointerMove(smart, { pointerType: "mouse" });
    expect(shown()).toBe("/company/smart.svg");
    fireEvent.pointerLeave(list);
    expect(shown()).toBeUndefined();
    fireEvent.pointerMove(within(screen.getByRole("list", { name: "Education" })).getByRole("listitem"), { pointerType: "mouse" });
    expect(shown()).toBe("/company/num.webp");
  });
});
