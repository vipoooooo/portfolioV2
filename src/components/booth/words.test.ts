import { expect, it } from "vitest";
import { FILMS } from "./films";
import { wordsFor } from "./words";

const still = { phase: "idle", taken: 0, trouble: null, saved: null, copied: null, film: 0, link: "viphou.vercel.app/booth" } as const;

it("only says what fits on the sign", () => {
  const moments = [
    ...FILMS.map((_, film) => ({ film })), { copied: "yes" }, { copied: "no" },
    ...(["asking", "ready", "posing", "printing", "done"] as const).map((phase) => ({ phase })),
    ...(["refused", "none", "busy"] as const).map((trouble) => ({ trouble })), { phase: "done", saved: "saved" },
  ] as Partial<Parameters<typeof wordsFor>[0]>[];
  for (const moment of moments)
    for (const line of wordsFor({ ...still, ...moment }).sign) expect(line.length, line).toBeLessThanOrEqual(23);
});

it("says that photos stay private while the browser asks for the camera", () => {
  const { sign, spoken } = wordsFor({ ...still, phase: "asking" });
  expect(sign.join()).toMatch(/Only you see the photos/);
  expect(spoken).toMatch(/stay on your device/);
});

it("gives the link itself when it could not be copied", () => {
  expect(wordsFor({ ...still, copied: "no" }).sign).toEqual([still.link]);
});
