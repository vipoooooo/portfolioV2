import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LegacyApp from "./LegacyApp";

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <LegacyApp />
    </MemoryRouter>
  );

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = () => {};
      unobserve = () => {};
      disconnect = () => {};
    }
  );
  vi.stubGlobal("scrollTo", () => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LegacyApp", () => {
  it("links project cards inside /legacy", async () => {
    open("/legacy");
    const card = await screen.findByRole(
      "link",
      { name: /SmartNas/i },
      { timeout: 5000 }
    );
    expect(card.getAttribute("href")).toBe("/legacy/project/smartnas");
  });

  it("opens a case study at /legacy/project/filelog", async () => {
    open("/legacy/project/filelog");
    const title = await screen.findByRole(
      "heading",
      { level: 1 },
      { timeout: 5000 }
    );
    expect(title.textContent).toBe("Filelog");
  });

  it("sends the logo back to /legacy", () => {
    open("/legacy/project/filelog");
    expect(
      screen.getByRole("link", { name: /Viphou logo/ }).getAttribute("href")
    ).toBe("/legacy");
  });

  it("shows the three public projects and no BillZone", async () => {
    const { container } = open("/legacy");
    await screen.findByRole("link", { name: /SmartNas/i }, { timeout: 5000 });
    const links = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href?.startsWith("/legacy/project/"));
    expect(links).toEqual([
      "/legacy/project/smartnas",
      "/legacy/project/eccc-website",
      "/legacy/project/filelog",
    ]);
    expect(container.textContent).not.toMatch(/billzone|merchant profiles/i);
  });

  it("keeps billzone hidden", async () => {
    open("/legacy/project/billzone");
    expect(await screen.findByText("Project not found")).toBeTruthy();
    expect(screen.queryByText(/BillZone/)).toBeNull();
  });

  it("shows the legacy 404 for unknown pages", async () => {
    open("/legacy/nope");
    expect(await screen.findByText("Page Not Found")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Go Back Home" }).getAttribute("href")
    ).toBe("/legacy");
  });
});
