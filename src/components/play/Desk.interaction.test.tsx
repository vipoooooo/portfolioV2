import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import Desk from "./Desk";

const button = (name: RegExp) => screen.getByRole("button", { name });
const piece = (name: RegExp) => button(name).closest<HTMLElement>("[data-piece]")!;

beforeEach(() => {
  stubBrowser({ reducedMotion: true });
  HTMLElement.prototype.setPointerCapture = vi.fn();
  render(<Desk />);
});

afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("Pieces on the table", () => {
  it("renews the data ring with a click, and back", async () => {
    const user = userEvent.setup();
    await user.click(button(/2.5 GB left/));
    expect(piece(/5.0 GB left/).textContent).toContain("5.0 GB");
    await user.click(button(/5.0 GB left/));
    expect(button(/2.5 GB left/)).toBeTruthy();
  });

  it("moves the ticket along", async () => {
    const user = userEvent.setup();
    await user.click(button(/Budget request, Waiting/));
    await user.click(button(/Budget request, Signed/));
    expect(piece(/Budget request, Sent/).textContent).toContain("On its way");
  });

  it("tops up the balance from either piece", async () => {
    const user = userEvent.setup();
    await user.click(button(/^Top up/));
    expect(button(/Balance 2.50 USD/)).toBeTruthy();
    await user.click(button(/^Balance/));
    expect(button(/Balance 4.50 USD/)).toBeTruthy();
  });

  it("works from the keyboard", async () => {
    const user = userEvent.setup();
    button(/2.5 GB left/).focus();
    await user.keyboard("{Enter}");
    expect(button(/5.0 GB left/)).toBeTruthy();
  });

  it("drags without a click, even when it comes back to where it began", () => {
    const ring = button(/2.5 GB left/);
    const at = (x: number) => ({ clientX: x, clientY: 0, pointerId: 1, bubbles: true });
    fireEvent(ring, new MouseEvent("pointerdown", at(100)));
    fireEvent(ring, new MouseEvent("pointermove", at(160)));
    expect(piece(/2.5 GB left/).style.transform).toContain("translate3d(60px");
    fireEvent(ring, new MouseEvent("pointermove", at(100)));
    fireEvent(ring, new MouseEvent("pointerup", at(100)));
    fireEvent.click(ring, { detail: 1 });
    expect(button(/2.5 GB left/)).toBeTruthy();
  });

  it("lets a finger tremble a little", () => {
    const ring = button(/2.5 GB left/);
    const at = (x: number) => ({ clientX: x, clientY: 0, pointerId: 1, bubbles: true });
    fireEvent(ring, new MouseEvent("pointerdown", at(100)));
    fireEvent(ring, new MouseEvent("pointermove", at(103)));
    fireEvent(ring, new MouseEvent("pointerup", at(103)));
    expect(button(/5.0 GB left/)).toBeTruthy();
  });
});

describe("The table on a phone", () => {
  const size = (name: "clientWidth" | "clientHeight", value: number) =>
    vi.spyOn(Element.prototype, name, "get").mockReturnValue(value);

  it("fits the card's height, so that every piece shows", () => {
    cleanup();
    stubBrowser({ reducedMotion: true, narrow: true });
    size("clientWidth", 335);
    size("clientHeight", 552);
    const { container } = render(<Desk />);
    const inner = container.querySelector<HTMLElement>("[data-tall]")!;
    expect(inner.style.transform).toContain("scale(0.5)");
    expect(inner.parentElement!.style.height).toBe("");
  });

  it("is as high as its pieces need everywhere else", () => {
    cleanup();
    size("clientWidth", 470);
    size("clientHeight", 100);
    const { container } = render(<Desk />);
    const inner = container.querySelector<HTMLElement>('[style*="scale(0.5)"]')!;
    expect(inner.parentElement!.style.height).toBe("280px");
  });
});
