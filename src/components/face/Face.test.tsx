import { act, cleanup, render } from "@testing-library/react";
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
function fakeWebGL() {
  const context = new Proxy(
    {},
    {
      get: (_, name) =>
        name === "getImageData"
          ? () => ({ data: new Uint8ClampedArray(64) })
          : () => 1,
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as never
  );
}
