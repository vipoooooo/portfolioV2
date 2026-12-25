import { act, cleanup, render, screen } from "@testing-library/react";
import {
  createMemoryRouter,
  RouterProvider,
  type NavigateOptions,
  type To,
} from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NewSite from "../site/NewSite";
import { restoreBrowser, stubBrowser } from "../../test/browser";

interface FakeAnimation {
  cancel: () => void;
  finish: () => void;
}
/** What a part keeps free above itself. */
const ROOM = 36;
let running: FakeAnimation[] = [];
const animate = vi.fn(() => {
  let settle = { done: () => {}, stop: () => {} };
  const finished = new Promise<void>((resolve, reject) => {
    settle = { done: resolve, stop: () => reject(new Error("cancelled")) };
  });
  finished.catch(() => {});
  const animation = { finished, cancel: settle.stop, finish: settle.done };
  running.push(animation);
  return animation;
});

const start = (path: string) => {
  const router = createMemoryRouter([{ path: "*", element: <NewSite /> }], {
    initialEntries: [path],
  });
  render(<RouterProvider router={router} />);
  const go = (to: To, options?: NavigateOptions) =>
    act(async () => {
      await router.navigate(to, options);
    });
  const back = () => act(async () => await router.navigate(-1));
  return { go, back };
};

const finishAll = () =>
  act(async () => {
    running.forEach((animation) => animation.finish());
  });

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const isClean = () =>
  !document.querySelector("[data-ghost]") &&
  !document.querySelector("[data-flying]") &&
  document.body.dataset.moving === undefined;

const mockAnimations = () => {
  running = [];
  animate.mockClear();
  Element.prototype.animate = animate as never;
  // jsdom has no layout: give every element a place inside the window.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 100, 100)
  );
};

afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("TransitionOutlet", () => {
  beforeEach(() => {
    stubBrowser();
    mockAnimations();
  });

  it("carries the picture across and then tidies up", async () => {
    const { go } = start("/");
    await go("/project/filelog");
    expect(title()).toBe("Every document, in one place");
    expect(document.querySelectorAll("[data-ghost]")).toHaveLength(1);
    expect(document.querySelector("[data-flying]")).toBeTruthy();
    expect(document.body.dataset.moving).toBe("");
    await finishAll();
    expect(isClean()).toBe(true);
  });

  it("settles on the last page after rapid changes", async () => {
    const { go, back } = start("/");
    await go("/project/filelog");
    await back();
    await go("/project/smartnas");
    await go("/project/eccc-website");
    expect(document.querySelectorAll("[data-ghost]").length).toBeLessThan(2);
    await finishAll();
    expect(title()).toBe("A tribunal’s record, open to everyone");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(isClean()).toBe(true);
  });

  it("moves focus to main after a page change", async () => {
    const { go } = start("/");
    await go("/project/filelog");
    expect(document.activeElement?.id).toBe("main");
  });

  it("scrolls from tab to tab, on one and the same page", async () => {
    const { go, back } = start("/");
    const table = screen.getByRole("group", { name: /Loose pieces/ });
    vi.stubGlobal("scrollY", 300);
    await go("/play");
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 300 - ROOM, behavior: "smooth" });
    expect(document.activeElement?.id).toBe("play");
    expect(document.title).toBe("Play | Viphou Chhun");
    expect(document.querySelector("[data-ghost]")).toBeNull();
    expect(screen.getByRole("group", { name: /Loose pieces/ })).toBe(table);
    await go("/");
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });
    await back();
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 300, behavior: "instant" });
  });

  it.each(["/play", "/about"])("starts at its own part on %s", (path) => {
    vi.stubGlobal("scrollY", 500);
    start(path);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 500 - ROOM, behavior: "instant" });
  });

  it("starts at the top on /", () => {
    start("/");
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("puts the page back where it was when going back", async () => {
    const { go, back } = start("/");
    vi.stubGlobal("scrollY", 640);
    await go("/project/filelog");
    vi.stubGlobal("scrollY", 0);
    vi.mocked(window.scrollTo).mockClear();
    await back();
    expect(window.scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ top: 640 })
    );
  });
});

describe("the way back from a project", () => {
  beforeEach(() => {
    stubBrowser();
    mockAnimations();
  });
  const press = (name: string) => act(async () => screen.getByRole("link", { name }).click());

  it("leads to the statue for someone who opened it there, and not to the work", async () => {
    const { go } = start("/play");
    vi.stubGlobal("scrollY", 2900);
    await go("/project/smartnas");
    vi.stubGlobal("scrollY", 0);
    vi.mocked(window.scrollTo).mockClear();
    await press("← Play");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 2900, behavior: "instant" });
  });

  it("still does after going on to the next project", async () => {
    const { go } = start("/play");
    vi.stubGlobal("scrollY", 2900);
    await go("/project/smartnas");
    vi.stubGlobal("scrollY", 1200);
    await go("/project/filelog");
    vi.mocked(window.scrollTo).mockClear();
    await press("← Play");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 2900, behavior: "instant" });
  });

  it("leads to the work for someone who came from there, or from outside", async () => {
    start("/project/smartnas");
    expect(screen.getByRole("link", { name: "← Work" }).getAttribute("href")).toBe("/#work");
  });
});

describe("TransitionOutlet with reduced motion", () => {
  it("changes page instantly", async () => {
    stubBrowser({ reducedMotion: true });
    mockAnimations();
    const { go } = start("/");
    await go("/project/filelog");
    expect(title()).toBe("Every document, in one place");
    expect(animate).not.toHaveBeenCalled();
    expect(isClean()).toBe(true);
    expect(document.activeElement?.id).toBe("main");
  });
});
