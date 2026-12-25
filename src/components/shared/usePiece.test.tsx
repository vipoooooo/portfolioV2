import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { usePiece, type Running } from "./usePiece";

const { bring, bringLater, savesData } = vi.hoisted(() => ({
  bring: vi.fn(async () => new ArrayBuffer(0)), bringLater: vi.fn(), savesData: vi.fn(() => false),
}));
vi.mock("./files", async () => ({
  bring, bringLater, savesData, release: vi.fn(), loadCode: (load: () => Promise<unknown>) => load(), OutdatedPage: class extends Error {},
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

const Piece = () => {
  const ref = React.useRef<HTMLElement | null>(null);
  const { phase, turn, again } = usePiece({ ref, files: FILES, code: async () => ({}), start });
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
  restoreBrowser();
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

it("says when the browser cannot show it at all", async () => {
  start.mockRejectedValue(new Error("Error creating WebGL context."));
  render(<Piece />);
  await near();
  expect(phase()).toBe("never");
});

it("comes back by itself when the phone took the picture away, but not for ever", async () => {
  render(<Piece />);
  await near();
  for (let i = 0; i < 2; i++) {
    const canvas = screen.getByTestId("canvas");
    act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
    expect(stop).toHaveBeenCalledTimes(i + 1);
    expect(screen.getByTestId("canvas")).not.toBe(canvas);
    await near();
    expect(phase()).toBe("here");
  }
  act(() => void screen.getByTestId("canvas").dispatchEvent(new Event("webglcontextlost")));
  expect(phase()).toBe("lost");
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
