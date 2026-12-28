import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { PAUSES, usePiece, type Running } from "./usePiece";

const { bring, bringLater, savesData } = vi.hoisted(() => ({
  bring: vi.fn(async () => new ArrayBuffer(0)), bringLater: vi.fn(), savesData: vi.fn(() => false),
}));
vi.mock("./files", async () => ({
  bring, bringLater, savesData, loadCode: (load: () => Promise<unknown>) => load(), OutdatedPage: class extends Error {},
}));

const seers: { margin?: string; see: (seen: boolean) => void }[] = [];
const near = (margin = "700px 0px") =>
  act(async () => {
    seers.filter((one) => one.margin === margin).at(-1)!.see(true);
    await new Promise((done) => setTimeout(done, 5));
  });
const stop = vi.fn();
const start = vi.fn<() => Promise<Running | null>>();
const FILES = ["one.glb"];
const busy = vi.fn(() => false);
/** How far the page is from it, in pixels. */
let far = 0;
const { reach, runShort } = vi.hoisted(() => ({ reach: vi.fn(() => ({ near: 700, far: Infinity, most: Infinity })), runShort: vi.fn() }));
vi.mock("./reach", () => ({ reach, runShort, farFrom: () => far }));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const come = async () => {
  act(() => seers.filter((one) => one.margin === "700px 0px").at(-1)!.see(true));
  await wait(5);
};
const noRoom = () => new Error("Error creating WebGL context.");

const Piece = () => {
  const ref = React.useRef<HTMLElement | null>(null);
  const { phase, turn, again } = usePiece({ ref, files: FILES, code: async () => ({}), start, busy });
  return (
    <section ref={ref}>
      <canvas key={turn} data-testid="canvas" />
      <button onClick={again}>{phase}</button>
    </section>
  );
};
const phase = () => screen.getByRole("button").textContent;

beforeEach(() => {
  stubBrowser();
  seers.length = 0;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void, options?: { rootMargin?: string }) {
      seers.push({ margin: options?.rootMargin, see: (seen) => callback([{ isIntersecting: seen }]) });
    }
    observe() {}
    disconnect() {}
  });
  savesData.mockReturnValue(false);
  for (const mock of [bring, bringLater, start, stop]) mock.mockClear();
  start.mockReset().mockResolvedValue({ stop, shown: Promise.resolve() });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  restoreBrowser();
  far = 0;
  reach.mockReturnValue({ near: 700, far: Infinity, most: Infinity });
  busy.mockReturnValue(false);
});

it("brings the files early, sets it up when someone is near, and clears it away", async () => {
  const { unmount } = render(<Piece />);
  await near("1800px 0px");
  expect(bringLater).toHaveBeenCalledWith(FILES);
  expect(start).not.toHaveBeenCalled();
  await near();
  expect(phase()).toBe("here");
  unmount();
  expect(stop).toHaveBeenCalledOnce();
});

it("is still coming until the first picture of it is there", async () => {
  let show = () => {};
  start.mockResolvedValue({ stop, shown: new Promise<void>((done) => (show = done)) });
  render(<Piece />);
  await near();
  expect(phase()).toBe("coming");
  await act(async () => show());
  expect(phase()).toBe("here");
});

it("can be asked for again when it did not come", async () => {
  bring.mockRejectedValueOnce(new Error("offline"));
  render(<Piece />);
  await near();
  expect(phase()).toBe("lost");
  fireEvent.click(screen.getByRole("button"));
  await near();
  expect(phase()).toBe("here");
});

it("says so at once when the browser does not know 3D", async () => {
  start.mockRejectedValue(noRoom());
  render(<Piece />);
  await near();
  expect(phase()).toBe("never");
});

it("gives up after a few tries, but can still be asked for", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("WebGL2RenderingContext", class {});
  start.mockRejectedValue(noRoom());
  render(<Piece />);
  await come();
  for (const pause of PAUSES) {
    expect(phase()).toBe("coming");
    await wait(pause);
    await come();
  }
  expect(phase()).toBe("lost");
  expect(start).toHaveBeenCalledTimes(PAUSES.length + 1);
});

it("comes by itself when the phone had no room for a moment", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("WebGL2RenderingContext", class {});
  start.mockRejectedValueOnce(noRoom()).mockRejectedValueOnce(new TypeError("null is not an object"));
  render(<Piece />);
  await come();
  expect(phase()).toBe("coming");
  await wait(PAUSES[0]);
  await come();
  await wait(PAUSES[1]);
  await come();
  expect(phase()).toBe("here");
});

it("comes back when the phone took the picture away, but not for ever", async () => {
  vi.useFakeTimers();
  render(<Piece />);
  await come();
  const lose = () => {
    const canvas = screen.getByTestId("canvas");
    act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
    return canvas;
  };
  for (const pause of PAUSES) {
    stop.mockClear();
    const canvas = lose();
    expect(stop).toHaveBeenCalledOnce();
    expect(runShort).toHaveBeenCalled();
    // The phone needs a moment first.
    await wait(pause - 50);
    expect(screen.getByTestId("canvas")).toBe(canvas);
    await wait(50);
    expect(screen.getByTestId("canvas")).not.toBe(canvas);
    await come();
    expect(phase()).toBe("here");
  }
  lose();
  expect(phase()).toBe("lost");
  fireEvent.click(screen.getByRole("button"));
  await come();
  // After a long time without trouble it counts anew.
  await wait(30_000);
  for (let i = 0; i < 6; i++) {
    lose();
    await wait(PAUSES[0]);
    await come();
    expect(phase()).toBe("here");
    await wait(30_000);
  }
});

it("is put away when there is no room for it far from the window, unless someone is busy with it", async () => {
  vi.useFakeTimers();
  reach.mockReturnValue({ near: 700, far: 520, most: 0 });
  render(<Piece />);
  await come();
  const scroll = async (to: number) => {
    far = to;
    window.dispatchEvent(new Event("scroll"));
    await wait(400);
  };
  await scroll(500);
  expect(phase()).toBe("here");
  busy.mockReturnValue(true);
  await scroll(900);
  expect(phase()).toBe("here");
  busy.mockReturnValue(false);
  const canvas = screen.getByTestId("canvas");
  await scroll(901);
  expect(phase()).toBe("away");
  expect(stop).toHaveBeenCalledOnce();
  // What was drawn on is given back, so it needs a new one.
  expect(screen.getByTestId("canvas")).not.toBe(canvas);
  far = 0;
  await come();
  expect(phase()).toBe("here");
});

it("stays when someone scrolls away and there is room for it", async () => {
  vi.useFakeTimers();
  reach.mockReturnValue({ near: 700, far: 520, most: 1 });
  render(<Piece />);
  await come();
  far = 5000;
  window.dispatchEvent(new Event("scroll"));
  await wait(400);
  expect(phase()).toBe("here");
  expect(stop).not.toHaveBeenCalled();
});

it("asks first when someone saves data", async () => {
  savesData.mockReturnValue(true);
  render(<Piece />);
  await near("1800px 0px");
  await near();
  expect(phase()).toBe("asked");
  expect(bring).not.toHaveBeenCalled();
  expect(bringLater).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button"));
  await near();
  expect(phase()).toBe("here");
});
