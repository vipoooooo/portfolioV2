import { expect, it } from "vitest";
import { dropCord } from "./cord";

it("goes as soon as the page is here", () => {
  document.body.innerHTML = '<div id="cord"></div>';
  dropCord();
  expect(document.getElementById("cord")).toBeNull();
  expect(dropCord).not.toThrow();
});
