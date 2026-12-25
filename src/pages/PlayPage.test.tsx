import { act, cleanup, render, screen } from "@testing-library/react";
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
  it("ends with the clock, the photo booth and the ID card, without the button machine", () => {
    const names = [...document.querySelectorAll("section[aria-labelledby]")].map(
      (section) => section.getAttribute("aria-labelledby")
    );
    expect(names.slice(-3)).toEqual(["clock", "photo-booth", "badge"]);
    expect(names).not.toContain("button-machine");
  });

  it("keeps the interactions on the table, not in boxes of their own", async () => {
    const table = screen.getByRole("group", { name: /Loose pieces/ });
    const renew = screen.getAllByRole("button", { name: /Renew data/ });
    expect(renew).toHaveLength(1);
    expect(table.contains(renew[0])).toBe(true);
    expect(screen.queryByText("Press to renew")).toBeNull();
  });

  it("brings a dropped piece straight home with reduced motion", async () => {
    const piece = document.querySelector<HTMLElement>("[data-piece]")!;
    piece.setPointerCapture = () => {};
    const send = (type: string, x: number) =>
      act(async () => {
        piece.dispatchEvent(
          new MouseEvent(type, { bubbles: true, clientX: x, clientY: 0 })
        );
        await new Promise((resolve) => setTimeout(resolve, 40));
      });
    await send("pointerdown", 0);
    await send("pointermove", 50);
    expect(piece.style.transform).not.toMatch(/translate3d\(0px, ?0px/);
    await send("pointerup", 50);
    expect(piece.style.transform).toMatch(/translate3d\(0px, ?0px/);
  });
});
