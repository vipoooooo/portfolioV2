import { afterEach, beforeEach, expect, it, vi } from "vitest";

const on = (coarse: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: coarse }));
beforeEach(() => void vi.resetModules());
afterEach(() => void vi.unstubAllGlobals());

it("keeps every piece on a computer, whatever happens", async () => {
  on(false);
  const { reach, runShort } = await import("./reach");
  runShort();
  expect(reach()).toEqual({ near: 700, far: Infinity, most: Infinity });
});

it("keeps only a few on a phone, and fewer after it ran short", async () => {
  on(true);
  const { reach, runShort } = await import("./reach");
  const before = reach();
  // It must not come and go at the same place.
  expect(before.far).toBeGreaterThan(before.near + 100);
  runShort();
  expect(reach().near).toBeLessThan(0);
  expect(reach().far).toBeLessThan(before.far);
  expect(reach().most).toBeLessThan(before.most);
});

it("knows how far something is, above and below", async () => {
  const { farFrom } = await import("./reach");
  const at = (top: number, bottom: number) => farFrom({ getBoundingClientRect: () => ({ top, bottom }) } as Element);
  expect(at(100, 300)).toBe(0);
  expect(at(window.innerHeight + 40, window.innerHeight + 90)).toBe(40);
  expect(at(-500, -70)).toBe(70);
});
