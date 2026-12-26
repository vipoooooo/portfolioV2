import { expect, it } from "vitest";
import { wordsFor } from "./words";

const still = { phase: "idle", taken: 0, trouble: null, saved: null } as const;

it("only says what fits on the sign", () => {
  const moments = [
    ...(["asking", "ready", "posing", "printing", "done"] as const).map((phase) => ({ phase })),
    ...(["refused", "none", "busy"] as const).map((trouble) => ({ trouble })), { phase: "done", saved: "saved" },
  ] as Partial<Parameters<typeof wordsFor>[0]>[];
  for (const moment of moments)
    for (const line of wordsFor({ ...still, ...moment }).sign) expect(line.length, line).toBeLessThanOrEqual(23);
});

it.each([
  [{}, /^Press the big button$/],
  [{ phase: "asking" }, /^Allow the camera$/],
  [{ phase: "ready" }, /^Pick a film on the dial$/],
  [{ phase: "posing", taken: 1 }, /^Photo 2 of 4/],
  [{ phase: "printing", taken: 4 }, /^Printing your photos$/],
  [{ phase: "done" }, /^Save your strip$/],
  [{ phase: "done", saved: "saved" }, /downloads/],
  [{ phase: "done", saved: "shared" }, /^Press for 4 more$/],
] as [Partial<Parameters<typeof wordsFor>[0]>, RegExp][])("begins with what to do now: %o", (moment, first) => {
  expect(wordsFor({ ...still, ...moment }).sign[0]).toMatch(first);
});

it("says that photos stay private while the browser asks for the camera", () => {
  const { sign, spoken } = wordsFor({ ...still, phase: "asking" });
  expect(sign.join()).toMatch(/Only you see the photos/);
  expect(spoken).toMatch(/stay on your device/);
});
