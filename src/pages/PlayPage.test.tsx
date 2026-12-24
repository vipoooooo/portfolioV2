import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  it("adds to the top-up balance", async () => {
    expect(screen.getByLabelText("Balance $0.20")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "+ $5" }));
    expect(screen.getByLabelText("Balance $5.20")).toBeTruthy();
  });

  it("renews the plan", async () => {
    const renew = screen.getByRole("button", { name: /Renew data/ });
    expect(renew.textContent).toContain("2.5 GB");
    await userEvent.click(renew);
    expect(renew.textContent).toContain("5.0 GB");
  });

  it("moves a document along", async () => {
    const tag = screen.getByRole("button", { name: /Waiting/ });
    await userEvent.click(tag);
    expect(tag.textContent).toBe("Signed");
    await userEvent.click(tag);
    expect(tag.textContent).toBe("Sent");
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
