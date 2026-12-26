import { expect, it } from "vitest";
import { inTwo } from "./sign";

it("breaks a line where both halves are about as long", () => {
  expect(inTwo("Save your strip")).toEqual(["Save your", "strip"]);
  expect(inTwo("Pick a film on the dial")).toEqual(["Pick a film", "on the dial"]);
  expect(inTwo("Printing")).toEqual(["Printing"]);
});
