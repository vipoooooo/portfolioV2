import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InViewVideo from "./InViewVideo";

let setInView: (isIntersecting: boolean) => void;
const observe = vi.fn();
const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();

const setup = (reduceMotion: boolean) => {
  vi.stubGlobal("matchMedia", () => ({ matches: reduceMotion }));
  const { container } = render(<InViewVideo src="/clip.mp4" />);
  return container.querySelector("video")!;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        setInView = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe = observe;
      disconnect = () => {};
    }
  );
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("InViewVideo", () => {
  it("does not preload, and plays only while on screen", () => {
    const video = setup(false);
    expect(video.getAttribute("preload")).toBe("none");
    expect(play).not.toHaveBeenCalled();

    act(() => setInView(true));
    expect(play).toHaveBeenCalledTimes(1);

    act(() => setInView(false));
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it("leaves playback to the visitor with reduced motion", () => {
    const video = setup(true);
    expect(observe).not.toHaveBeenCalled();
    expect(video.controls).toBe(true);
  });
});
