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

/** jsdom has no layout: the parts are 2000 pixels high each. */
const scrollTo = (y: number) => {
  ["work", "play", "about"].forEach((id, index) => {
    document.getElementById(id)!.getBoundingClientRect = () =>
      new DOMRect(0, index * 2000 - y, 800, 1800);
  });
  vi.stubGlobal("scrollY", y);
  fireEvent.scroll(window);
};

beforeEach(() => {
  stubBrowser();
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(6000);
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

  it("marks the tab of the part on screen, from the first moment", () => {
    open("/");
    expect(current()).toEqual(["Work"]);
    act(() => scrollTo(2000));
    expect(current()).toEqual(["Play"]);
    act(() => scrollTo(4000));
    expect(current()).toEqual(["About"]);
    act(() => scrollTo(0));
    expect(current()).toEqual(["Work"]);
  });

  it("takes the address and the title along, once the scrolling rests", () => {
    vi.useFakeTimers();
    open("/");
    act(() => scrollTo(2000));
    expect(window.location.pathname).toBe("/");
    act(() => scrollTo(4000));
    act(() => void vi.advanceTimersByTime(400));
    expect(window.location.pathname).toBe("/about");
    expect(document.title).toBe("About | Viphou Chhun");
    act(() => scrollTo(0));
    act(() => void vi.advanceTimersByTime(400));
    expect(window.location.pathname).toBe("/");
    expect(document.title).toBe("Viphou Chhun | UXUI Designer");
  });
});
