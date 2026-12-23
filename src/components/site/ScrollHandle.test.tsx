import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ScrollHandle from "./ScrollHandle";
import { handleAt } from "./scrollHandleSize";

const VIEW = 800;
const scrollBy = (y: number) => {
  vi.stubGlobal("scrollY", y);
  fireEvent.scroll(window);
};
const setPage = (height: number) =>
  vi
    .spyOn(document.documentElement, "scrollHeight", "get")
    .mockReturnValue(height);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("innerHeight", VIEW);
  vi.stubGlobal("scrollTo", vi.fn());
  HTMLElement.prototype.setPointerCapture = () => {};
  setPage(3200);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.body.dataset.moving;
});

const draw = () => render(<ScrollHandle />).container.firstChild as HTMLElement;
/** jsdom has no pointer events with a position. */
const point = (handle: HTMLElement, type: string, clientY = 0) =>
  fireEvent(handle, new MouseEvent(type, { bubbles: true, button: 0, clientY }));
const isShown = (handle: HTMLElement) => handle.dataset.shown !== undefined;

describe("ScrollHandle", () => {
  it("runs from the top of the window to the bottom", () => {
    const top = handleAt(0, VIEW, 3200)!;
    const end = handleAt(2400, VIEW, 3200)!;
    expect(top.top).toBe(4);
    expect(end.top + end.length).toBe(VIEW - 4);
    expect(handleAt(0, VIEW, 100000)!.length).toBe(40);
    expect(handleAt(0, VIEW, VIEW)).toBeNull();
  });

  it("shows only while the page scrolls", () => {
    const handle = draw();
    expect(isShown(handle)).toBe(false);
    scrollBy(300);
    expect(isShown(handle)).toBe(true);
    act(() => void vi.advanceTimersByTime(2000));
    expect(isShown(handle)).toBe(false);
  });

  it("stays while the mouse is on it", () => {
    const handle = draw();
    scrollBy(300);
    fireEvent.pointerEnter(handle);
    act(() => void vi.advanceTimersByTime(5000));
    expect(isShown(handle)).toBe(true);
    fireEvent.pointerLeave(handle);
    act(() => void vi.advanceTimersByTime(2000));
    expect(isShown(handle)).toBe(false);
  });

  it("can be dragged through the page", () => {
    const handle = draw();
    scrollBy(0);
    point(handle, "pointerdown", 50);
    point(handle, "pointermove", 10050);
    const [{ top }] = vi.mocked(window.scrollTo).mock.lastCall as unknown as [
      ScrollToOptions,
    ];
    expect(top).toBeGreaterThanOrEqual(2400);
    point(handle, "pointerup");
    vi.mocked(window.scrollTo).mockClear();
    point(handle, "pointermove", 60);
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("stays away on short pages and while pages change", () => {
    const handle = draw();
    document.body.dataset.moving = "";
    scrollBy(300);
    expect(isShown(handle)).toBe(false);
    delete document.body.dataset.moving;
    setPage(VIEW);
    scrollBy(0);
    expect(isShown(handle)).toBe(false);
  });
});
