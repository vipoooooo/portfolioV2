import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Arriving, { SLOW } from "./Arriving";

const { state, tell } = vi.hoisted(() => ({ state: { part: 0 }, tell: new Set<() => void>() }));
vi.mock("./files", () => ({
  partOf: () => state.part,
  sentFor: () => 1_240_000,
  watchFiles: (go: () => void) => {
    tell.add(go);
    return () => void tell.delete(go);
  },
}));

const again = vi.fn();
const show = (phase: Parameters<typeof Arriving>[0]["phase"]) =>
  render(<Arriving piece="badge" files={["badge.glb"]} phase={phase} again={again} />);
const come = (part: number) =>
  act(() => {
    state.part = part;
    tell.forEach((go) => go());
  });

beforeEach(() => {
  vi.useFakeTimers();
  state.part = 0;
  again.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "onLine");
});

describe("Arriving", () => {
  it("shows how much has come, and never goes back", () => {
    show("coming");
    const bar = screen.getByRole("progressbar", { name: "Loading the ID card" });
    come(0.5);
    const half = Number(bar.getAttribute("aria-valuenow"));
    expect(half).toBeGreaterThan(30);
    expect(half).toBeLessThan(60);
    come(0.2);
    expect(Number(bar.getAttribute("aria-valuenow"))).toBe(half);
    // Something is still to be done when all of it is here.
    come(1);
    expect(Number(bar.getAttribute("aria-valuenow"))).toBeLessThan(100);
  });

  it("does not look like loading when it was here before", () => {
    const { rerender } = show("here");
    come(1);
    for (const phase of ["away", "coming"] as const)
      rerender(<Arriving piece="badge" files={["badge.glb"]} phase={phase} again={again} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    // Unless something really has to come once more.
    come(0.4);
    expect(screen.queryByRole("progressbar")).not.toBeNull();
  });

  it("does not blame the connection when everything has come", () => {
    vi.useFakeTimers();
    show("coming");
    come(1);
    act(() => void vi.advanceTimersByTime(SLOW + 10));
    expect(screen.queryByText(/connection/)).toBeNull();
    expect(screen.queryByText(/Almost there/)).not.toBeNull();
    vi.useRealTimers();
  });

  it("only speaks up when it takes long", () => {
    show("coming");
    expect(screen.queryByText(/slow/i)).toBeNull();
    act(() => void vi.advanceTimersByTime(SLOW));
    expect(screen.getByText(/slow/i)).toBeTruthy();
  });

  it("says when there is no connection at all", () => {
    show("coming");
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    act(() => void window.dispatchEvent(new Event("offline")));
    expect(screen.getByText(/offline/i)).toBeTruthy();
  });

  it("can be asked for again when it is lost", () => {
    show("lost");
    expect(screen.getByText(/ID card did not load/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(again).toHaveBeenCalledOnce();
  });

  it("says how large it is to people who save data", () => {
    show("asked");
    fireEvent.click(screen.getByRole("button", { name: "Load the ID card, 1.2 MB" }));
    expect(again).toHaveBeenCalledOnce();
  });

  it("offers nothing when the browser cannot show it, and is gone once it is here", () => {
    const { rerender } = show("never");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(/3D/)).toBeTruthy();
    rerender(<Arriving piece="badge" files={["badge.glb"]} phase="here" again={again} />);
    expect(screen.queryByText(/3D/)).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
