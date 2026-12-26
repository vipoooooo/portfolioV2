import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import PlayPage from "./PlayPage";
import { restoreBrowser, stubBrowser } from "../test/browser";

beforeEach(() => {
  stubBrowser({ reducedMotion: true });
  render(<PlayPage />, { wrapper: MemoryRouter });
});

afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("PlayPage", () => {
  it("has the statue, the records, the photo booth and the ID card, and nothing else", () => {
    const names = [...document.querySelectorAll("section[aria-labelledby]")].map(
      (section) => section.getAttribute("aria-labelledby")
    );
    expect(names).toEqual(["sculpture", "records", "photo-booth", "badge"]);
  });
});
