import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import Face from "./Face";
import { lookAt } from "./faceRenderer";

afterEach(() => {
  cleanup();
  restoreBrowser();
  vi.resetModules();
});

describe("Face", () => {
  it("shows a still face with reduced motion", () => {
    stubBrowser({ reducedMotion: true });
    const { container } = render(<Face size={60} />);
    expect(container.querySelector("img")!.getAttribute("src")).toBe(
      "/work/face.webp"
    );
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("shows a still face without WebGL", async () => {
    stubBrowser();
    loadImagesAtOnce();
    const { container } = render(<Face size={60} />);
    await act(async () => {});
    expect(container.querySelector("img")).toBeTruthy();
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("stops drawing when the last face unmounts", async () => {
    stubBrowser();
    loadImagesAtOnce();
    fakeWebGL();
    const frames = new Set<number>();
    let id = 0;
    vi.stubGlobal("requestAnimationFrame", () => (frames.add(++id), id));
    vi.stubGlobal("cancelAnimationFrame", (n: number) => frames.delete(n));
    const added = vi.spyOn(window, "addEventListener");
    const removed = vi.spyOn(window, "removeEventListener");
    const moves = (spy: { mock: { calls: unknown[][] } }) =>
      spy.mock.calls.filter(([type]) => type === "pointermove").length;

    // The renderer is shared and set up once, so load a fresh copy of it.
    vi.resetModules();
    const { default: FreshFace } = await import("./Face");
    const { container, unmount } = render(<FreshFace size={60} />);
    await act(async () => {});
    expect(container.querySelector("canvas")).toBeTruthy();
    expect(moves(added)).toBe(1);
    expect(frames.size).toBe(1);

    unmount();
    expect(moves(removed)).toBe(1);
    expect(frames.size).toBe(0);
  });
});

describe("blinking", () => {
  /** Renders a face in a button and steps through its frames by hand. */
  const setUp = async () => {
    stubBrowser();
    loadImagesAtOnce();
    const lids: number[] = [];
    fakeWebGL((closed) => lids.push(closed));
    let next: FrameRequestCallback | null = null;
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("cancelAnimationFrame", () => (next = null));
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
      next = run;
      return 1;
    });
    vi.resetModules();
    const { default: FreshFace } = await import("./Face");
    const { getByRole } = render(
      <button>
        <FreshFace size={60} />
      </button>
    );
    await act(async () => {});
    const play = (ms: number) => {
      const from = lids.length;
      for (const end = now + ms; now < end; ) {
        now += 16;
        const run = next;
        next = null;
        run?.(now);
      }
      return lids.slice(from);
    };
    play(200);
    return { button: getByRole("button"), play, resting: () => next === null };
  };

  it("closes the eyes fully on a quick click, then opens them", async () => {
    const { button, play, resting } = await setUp();
    expect(resting()).toBe(true);
    fireEvent.pointerDown(button);
    const closing = play(32);
    fireEvent.pointerUp(button);
    fireEvent.click(button, { detail: 1 });
    expect(Math.max(...closing, ...play(100))).toBeGreaterThan(0.95);
    expect(play(500).at(-1)).toBeLessThan(0.01);
    expect(resting()).toBe(true);
  });

  it("keeps the eyes closed while pressed", async () => {
    const { button, play } = await setUp();
    fireEvent.pointerDown(button);
    expect(play(1000).at(-1)).toBeGreaterThan(0.95);
  });

  it("blinks when the button is used from the keyboard", async () => {
    const { button, play } = await setUp();
    fireEvent.click(button, { detail: 0 });
    expect(Math.max(...play(130))).toBeGreaterThan(0.95);
    expect(play(500).at(-1)).toBeLessThan(0.01);
  });
});

describe("lookAt", () => {
  const face = { x: 0, y: 0, width: 60, height: 60 };
  const right = (fromEdge: number) => ({ x: 60 + fromEdge, y: 30 });

  beforeEach(() => stubBrowser());

  it("ignores a pointer far away", () => {
    expect(lookAt(face, right(171), false)).toEqual({ near: false, x: 0, y: 0 });
    expect(lookAt(face, null, true)).toEqual({ near: false, x: 0, y: 0 });
  });

  it("looks at a pointer close by, and keeps looking a little longer", () => {
    const close = lookAt(face, right(169), false);
    expect(close.near).toBe(true);
    expect(close.x).toBeGreaterThan(0.9);
    expect(close.y).toBe(0);
    expect(lookAt(face, right(209), true).near).toBe(true);
    expect(lookAt(face, right(211), true).near).toBe(false);
  });
});

function loadImagesAtOnce() {
  vi.stubGlobal(
    "Image",
    class {
      width = 4;
      height = 4;
      onload = () => {};
      set src(_: string) {
        queueMicrotask(() => this.onload());
      }
    }
  );
}

/** Just enough of a drawing context for the renderer to believe it works. */
function fakeWebGL(onLid: (closed: number) => void = () => {}) {
  const context = new Proxy(
    {},
    {
      get: (_, name) =>
        name === "getImageData"
          ? () => ({ data: new Uint8ClampedArray(64) })
          : name === "uniform1f"
            ? (_: unknown, closed: number) => onLid(closed)
            : () => 1,
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as never
  );
}
