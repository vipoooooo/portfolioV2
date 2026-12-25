import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passCards } from "./passCards";

const root = document.documentElement;
const resting = () => root.style.getPropertyValue("scroll-snap-type");

describe("passCards", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it("lets the page go past the cards until it has arrived", () => {
    passCards();
    expect(resting()).toBe("none");
    window.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(400);
    expect(resting()).toBe("none");
    window.dispatchEvent(new Event("scrollend"));
    expect(resting()).toBe("");
  });

  it("gives the page back to a finger at once", () => {
    passCards();
    window.dispatchEvent(new Event("touchstart"));
    expect(resting()).toBe("");
  });

  it("does not wait forever when there was nowhere to go", () => {
    passCards();
    vi.advanceTimersByTime(3000);
    expect(resting()).toBe("");
  });

  it("starts again for a second jump during the first", () => {
    passCards();
    vi.advanceTimersByTime(1400);
    passCards();
    vi.advanceTimersByTime(1000);
    expect(resting()).toBe("none");
  });
});
