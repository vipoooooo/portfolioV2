import { expect, it } from "vitest";
import { wordsFor } from "./words";

const still = { phase: "idle", taken: 0, trouble: null, saved: null, strips: 0, stop: null } as const;

it("only says what fits on the sign", () => {
  const moments = [
    ...(["asking", "ready", "posing", "printing"] as const).map((phase) => ({ phase })),
    ...(["refused", "none", "busy"] as const).map((trouble) => ({ trouble })),
    ...([0, 1, null] as const).flatMap((stop) => [0, 1, 2, 3].flatMap((strips) =>
      ([null, "saved", "shared"] as const).map((saved) => ({ phase: "done" as const, stop, strips, saved })))),
  ] as Partial<Parameters<typeof wordsFor>[0]>[];
  for (const moment of moments)
    for (const line of wordsFor({ ...still, ...moment }).sign) expect(line.length, line).toBeLessThanOrEqual(23);
});

it.each([
  [{}, /^Press the big button$/],
  [{ phase: "asking" }, /^Allow the camera$/],
  [{ phase: "ready" }, /^Press again to start$/],
  [{ phase: "posing" }, /^Get ready to smile$/],
  [{ phase: "posing", taken: 1 }, /^1 of 4 photos taken$/],
  [{ phase: "posing", taken: 1, over: true }, /^Click again to stop$/],
  [{ phase: "done", strips: 1, carried: "hand" }, /^Drop it in the trash$/],
  [{ phase: "done", strips: 1, carried: "over" }, /^Let go to throw it away$/],
  [{ phase: "printing", taken: 4 }, /^Printing your photos$/],
  [{ phase: "done", strips: 1 }, /^Save your strip$/],
  [{ phase: "done", strips: 2, stop: 1 }, /^Save all your strips$/],
  [{ phase: "done", strips: 1, saved: "saved" }, /downloads/],
  [{ phase: "done", strips: 1, saved: "shared" }, /^Press for 4 more$/],
  [{ phase: "done", strips: 1, saved: "shared", stop: 1 }, /^Drag down for 4 more$/],
  [{ phase: "done", strips: 1, stop: 0 }, /^Press for 4 more$/],
  [{ stop: 1 }, /^Your photos land here$/],
  [{ trouble: "refused", strips: 1, stop: 0 }, /said no/],
] as [Partial<Parameters<typeof wordsFor>[0]>, RegExp][])("begins with what to do now: %o", (moment, first) => {
  expect(wordsFor({ ...still, ...moment }).sign[0]).toMatch(first);
});

it("says that photos stay private while the browser asks for the camera", () => {
  const { sign, spoken } = wordsFor({ ...still, phase: "asking" });
  expect(sign.join()).toMatch(/Only you see the photos/);
  expect(spoken).toMatch(/stay on your device/);
});

it("only speaks of another film where there is a dial", () => {
  const said = (stop: 1 | null, saved: "shared" | null) => JSON.stringify(wordsFor({ ...still, phase: "done", strips: 1, stop, saved }));
  for (const saved of [null, "shared"] as const) {
    expect(said(null, saved)).toMatch(/another film/i);
    expect(said(1, saved)).not.toMatch(/film|dial/i);
  }
});

it("tells how to get to the other half of a phone, and what goes when the tray is full", () => {
  const sign = (stop: 0 | 1, strips: number) => wordsFor({ ...still, phase: "done", strips, stop }).sign;
  expect(sign(0, 1)).toContain("Drag up for your strip");
  expect(sign(1, 1)).toContain("Drag down for 4 more");
  expect(sign(0, 2)).not.toContain("The oldest strip goes");
  expect(sign(0, 3)).toContain("The oldest strip goes");
});
