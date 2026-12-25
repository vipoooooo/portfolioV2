import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { stopAt, useOneStop } from "./useOneStop";

describe("stopAt", () => {
  it("finds the nearest one, and stays in the long one while it is read", () => {
    expect(stopAt([0, -192, -880, -3000, -4000])).toBe(0);
    expect(stopAt([185, -7, -695, -3000, -4000])).toBe(1);
    expect(stopAt([5000, 4000, 3000, 900, -300])).toBe(3);
    expect(stopAt([])).toBe(0);
  });
});

describe("useOneStop", () => {
  const Page = () => {
    useOneStop();
    return (
      <main id="main">
        <div data-intro="" />
        {["a", "b", "c"].map((id) => (
          <div key={id} id={id}><div data-card="" /></div>
        ))}
        <section id="about" />
        <div data-foot="" />
      </main>
    );
  };
  const shut = () =>
    [...document.querySelectorAll<HTMLElement>("#main > *")].map(
      (stop) => stop.style.getPropertyValue("scroll-snap-align") === "none"
    );
  beforeEach(() => {
    vi.useFakeTimers();
    stubBrowser({ narrow: true });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const i = [...document.querySelectorAll("#main > *")].indexOf(this);
      return { top: i * 700 } as DOMRect;
    });
  });
  afterEach(() => {
    cleanup();
    restoreBrowser();
    vi.useRealTimers();
  });

  it("lets a swipe rest only at the next stop, until the page is still", () => {
    render(<Page />);
    fireEvent.touchStart(window, { touches: [{}] });
    expect(shut()).toEqual([false, false, true, true, true, true]);
    vi.stubGlobal("scrollY", 300);
    fireEvent.scroll(window);
    vi.advanceTimersByTime(1000);
    // The finger is still down.
    expect(shut()).toContain(true);
    fireEvent.touchEnd(window, { touches: [] });
    fireEvent.scroll(window);
    vi.advanceTimersByTime(2000);
    expect(shut()).not.toContain(true);
  });

  it("waits for the browser to say that the scrolling ended, if it can", () => {
    vi.stubGlobal("onscrollend", null);
    render(<Page />);
    fireEvent.touchStart(window, { touches: [{}] });
    vi.stubGlobal("scrollY", 300);
    fireEvent.scroll(window);
    fireEvent.touchEnd(window, { touches: [] });
    // A slow phone can go this long between two frames of a swipe.
    vi.advanceTimersByTime(400);
    expect(shut()).toContain(true);
    fireEvent(window, new Event("scrollend"));
    expect(shut()).not.toContain(true);
  });

  it("opens everything at once after a tap, for the menu", () => {
    render(<Page />);
    fireEvent.touchStart(window, { touches: [{}] });
    fireEvent.touchEnd(window, { touches: [] });
    expect(shut()).not.toContain(true);
  });
});
