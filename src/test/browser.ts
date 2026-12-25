import { vi } from "vitest";

/** Browser features that jsdom lacks. Call in beforeEach. */
export const stubBrowser = ({ reducedMotion = false, narrow = false } = {}) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (reducedMotion && query.includes("reduced-motion")) ||
      (narrow && query.includes("max-width")),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  class Observer {
    observe = () => {};
    unobserve = () => {};
    disconnect = () => {};
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("scrollTo", vi.fn());
  // Whatever a page downloads is there at once, and empty.
  vi.stubGlobal("fetch", vi.fn(async () => new Response(new ArrayBuffer(8))));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
};

export const restoreBrowser = () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
};
