import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import FlagWord from "./FlagWord";

/** Everything but the drawing, which needs a graphics card. */
const { draw, makePen } = vi.hoisted(() => {
  const draw = vi.fn();
  return { draw, makePen: vi.fn((): { draw: typeof draw } | null => ({ draw })) };
});
vi.mock("./draw", async (original) => ({ ...(await original<object>()), makePen }));

let load: () => void;

beforeEach(() => {
  stubBrowser();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("hover") }));
  vi.stubGlobal(
    "Image",
    class {
      onload = () => {};
      src = "";
      constructor() {
        load = () => this.onload();
      }
    }
  );
  render(<FlagWord flag="/flag.svg">Cambodia</FlagWord>);
});

afterEach(() => {
  cleanup();
  restoreBrowser();
  vi.unstubAllGlobals();
});

const word = () => screen.getByText("Cambodia");
const flag = () => document.querySelector("body > div > canvas")!;
/** jsdom has no pointer events with a type and a place of their own. */
const point = (type: string, pointerType = "mouse") => {
  const event = new MouseEvent(type, { bubbles: true, clientX: 40, clientY: 90 });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(word(), event);
};

describe("FlagWord", () => {
  it("turns the mouse into the flag over the word, and back beside it", () => {
    act(() => load());
    point("pointermove");
    expect(flag().hasAttribute("data-on")).toBe(true);
    expect(draw).toHaveBeenCalled();
    expect(flag().parentElement!.style.transform).toContain("translate(40px, 90px)");
    point("pointerout");
    expect(flag().hasAttribute("data-on")).toBe(false);
  });

  it("keeps the normal mouse while there is no picture, and does nothing for a finger", () => {
    point("pointermove");
    expect(word().hasAttribute("data-on")).toBe(false);
    act(() => load());
    point("pointermove", "touch");
    expect(word().hasAttribute("data-on")).toBe(false);
  });

  it("keeps the normal mouse where nothing can draw the flag", () => {
    makePen.mockReturnValueOnce(null);
    act(() => load());
    point("pointermove");
    expect(word().hasAttribute("data-on")).toBe(false);
  });
});
