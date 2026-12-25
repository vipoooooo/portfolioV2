import { afterEach, expect, it, vi } from "vitest";
import { openCurtain, whenOpen } from "./curtain";

const root = document.documentElement;
afterEach(() => void delete root.dataset.opening);

it("lets things wait until the page can be seen", async () => {
  const go = vi.fn();
  root.dataset.opening = "";
  whenOpen(go);
  root.dataset.light = "off";
  await new Promise((done) => setTimeout(done));
  expect(go).not.toHaveBeenCalled();
  openCurtain();
  await new Promise((done) => setTimeout(done));
  expect(go).toHaveBeenCalledOnce();
  delete root.dataset.light;
});

it("does not let them wait where nothing is played", () => {
  const go = vi.fn();
  whenOpen(go);
  expect(go).toHaveBeenCalledOnce();
});
