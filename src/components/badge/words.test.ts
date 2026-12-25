import { expect, it } from "vitest";
import { callName, wordsFor, type Moment } from "./words";

const now: Moment = { phase: "hang", host: true, name: "", count: 0, trouble: null, saved: null };

it("greets people by their first name, however it was typed", () => {
  expect(callName("  ANN lee ")).toBe("Ann");
  expect(callName("élodie")).toBe("Élodie");
  expect(callName("វិភូ")).toBe("វិភូ");
  expect(callName("")).toBe("");
  expect(wordsFor({ ...now, phase: "edit", host: false, name: "DANA" }).title).toBe("Hello, Dana");
  expect(wordsFor({ ...now, phase: "edit", host: false }).title).toBe("Hello, you");
});

it("says what to do at every moment, on the wall", () => {
  expect(wordsFor(now).text).toMatch(/Tap it to make your own/);
  expect(wordsFor({ ...now, phase: "counting", count: 2 }).title).toBe("2");
  expect(wordsFor({ ...now, phase: "asking" }).text).toMatch(/stays on your device/);
  expect(wordsFor({ ...now, phase: "edit", trouble: "refused" }).text).toMatch(/Choose a picture/);
  expect(wordsFor({ ...now, host: false, saved: "saved" }).text).toMatch(/downloads/);
});
