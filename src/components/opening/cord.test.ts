import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { dropSpareCord, takeCord } from "./cord";

const { state, tell } = vi.hoisted(() => ({ state: { part: 0 }, tell: new Set<() => void>() }));
vi.mock("../shared/files", () => ({
  partOf: () => state.part,
  watchFiles: (go: () => void) => {
    tell.add(go);
    return () => void tell.delete(go);
  },
}));

const cord = () => document.getElementById("cord");
const come = (part: number) => {
  state.part = part;
  tell.forEach((go) => go());
};
beforeEach(() => {
  vi.useFakeTimers();
  state.part = 0;
  document.body.innerHTML = '<div id="cord"><span></span></div>';
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

it("gets longer as the card comes, and is pulled up when it is here", () => {
  const { drop } = takeCord(null);
  dropSpareCord();
  come(0.5);
  const half = Number(cord()!.style.getPropertyValue("--part"));
  come(0.3);
  expect(Number(cord()!.style.getPropertyValue("--part"))).toBe(half);
  come(1);
  expect(Number(cord()!.style.getPropertyValue("--part"))).toBeGreaterThan(half);
  expect(cord()!.textContent).toBe("92%");
  drop();
  expect(cord()!.dataset.gone).toBe("");
  vi.advanceTimersByTime(500);
  expect(cord()).toBeNull();
  expect(tell.size).toBe(0);
});

it("goes at once on a page without the card", () => {
  dropSpareCord();
  expect(cord()).toBeNull();
});
