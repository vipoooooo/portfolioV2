import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NewSite from "../components/site/NewSite";
import { restoreBrowser, stubBrowser } from "../test/browser";

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <NewSite />
    </MemoryRouter>
  );
const current = () =>
  screen
    .getAllByRole("link")
    .filter((link) => link.hasAttribute("aria-current"))
    .map((link) => link.textContent);

/** jsdom has no layout: the opening is 900 pixels high, and the parts 2000 each. */
const OPENING = 900;
const scrollTo = (y: number) => {
  document.querySelector("[data-intro]")!.getBoundingClientRect = () => new DOMRect(0, -y, 800, OPENING);
  ["work", "play", "about"].forEach((id, index) => {
    document.getElementById(id)!.getBoundingClientRect = () =>
      new DOMRect(0, OPENING + index * 2000 - y, 800, 1800);
  });
  vi.stubGlobal("scrollY", y);
  fireEvent.scroll(window);
};

beforeEach(() => {
  stubBrowser();
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(6900);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  restoreBrowser();
  window.history.replaceState(null, "", "/");
});

describe("HomePage", () => {
  it.each(["/", "/play", "/about", "/play/"])("has all three parts on %s", (path) => {
    const { container } = open(path);
    const ids = [...container.querySelectorAll("[data-part]")].map(({ id }) => id);
    expect(ids).toEqual(["work", "play", "about"]);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("begins with who this is, above the work", () => {
    const { container } = open("/");
    const all = [...container.querySelectorAll("[data-intro], [data-part]")];
    expect(all[0].querySelector("h1")?.textContent).toBe("Hi, I’m Viphou.");
    expect(all[1].id).toBe("work");
  });

  it("leaves the stops alone during a swipe, or Safari pulls the page back", () => {
    stubBrowser({ narrow: true });
    const { container } = open("/");
    const styles = () => [...container.querySelectorAll("[style]")].map((one) => one.getAttribute("style")).join();
    fireEvent.touchStart(window, { touches: [{}] });
    fireEvent.scroll(window);
    expect(styles()).not.toContain("scroll-snap");
    fireEvent.touchEnd(window, { touches: [] });
    expect(styles()).not.toContain("scroll-snap");
    expect(document.documentElement.style.getPropertyValue("scroll-snap-type")).toBe("");
  });

  it("marks the tab of the part on screen, and none during the opening", () => {
    open("/");
    act(() => scrollTo(0));
    expect(current()).toEqual([]);
    act(() => scrollTo(1000));
    expect(current()).toEqual(["Work"]);
    act(() => scrollTo(3000));
    expect(current()).toEqual(["Play"]);
    act(() => scrollTo(4900));
    expect(current()).toEqual(["About"]);
    act(() => scrollTo(50));
    expect(current()).toEqual([]);
  });

  it("takes the address and the title along, once the scrolling rests", () => {
    vi.useFakeTimers();
    open("/");
    act(() => scrollTo(3000));
    expect(window.location.pathname).toBe("/");
    act(() => scrollTo(4900));
    act(() => void vi.advanceTimersByTime(400));
    expect(window.location.pathname).toBe("/about");
    expect(document.title).toBe("About | Viphou Chhun");
    act(() => scrollTo(0));
    act(() => void vi.advanceTimersByTime(400));
    expect(window.location.pathname).toBe("/");
    expect(document.title).toBe("Viphou Chhun | UXUI Designer");
  });
});
