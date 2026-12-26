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
  it("has the ID card, the statue, the records and the photo booth, and nothing else", () => {
    const names = [...document.querySelectorAll("section[aria-labelledby]")].map(
      (section) => section.getAttribute("aria-labelledby")
    );
    expect(names).toEqual(["badge", "sculpture", "records", "photo-booth"]);
  });
});
