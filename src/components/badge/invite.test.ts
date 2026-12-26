import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { whenNear } from "../shared/whenNear";
import { COMES, invite, onInvite, takeInvite } from "./invite";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", class {
    observe: () => void;
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      this.observe = () => callback([{ isIntersecting: true }]);
    }
    disconnect() {}
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("counts once, and tells whoever listens", () => {
  const listen = vi.fn();
  const stop = onInvite(listen);
  expect(takeInvite()).toBe(false);
  invite();
  expect(listen).toHaveBeenCalledOnce();
  expect(takeInvite()).toBe(true);
  expect(takeInvite()).toBe(false);
  stop();
  invite();
  expect(listen).toHaveBeenCalledOnce();
  takeInvite();
});

it("keeps the neighbours waiting until the card is in the hand", async () => {
  invite();
  const booth = vi.fn();
  whenNear(document.body, booth);
  await vi.advanceTimersByTimeAsync(2000);
  expect(booth).not.toHaveBeenCalled();
  takeInvite();
  await vi.advanceTimersByTimeAsync(COMES + 10);
  expect(booth).toHaveBeenCalledOnce();
});

it("does not keep them waiting for a card that never comes", async () => {
  invite();
  const booth = vi.fn();
  whenNear(document.body, booth);
  await vi.advanceTimersByTimeAsync(7000);
  expect(booth).toHaveBeenCalledOnce();
  takeInvite();
});
