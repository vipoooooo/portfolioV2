import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadLetters } from "./letters";

const load = vi.fn(async () => []);
beforeEach(() => {
  vi.useFakeTimers();
  load.mockClear();
  Object.defineProperty(document, "fonts", { configurable: true, value: { load } });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, "fonts");
  document.head.innerHTML = "";
});
const sheet = () => {
  const link = document.createElement("link");
  link.dataset.letters = "";
  document.head.append(link);
  return link;
};

it("asks for a typeface only once the page knows it", async () => {
  const link = sheet();
  const letters = loadLetters("600 24px Inter");
  await vi.advanceTimersByTimeAsync(100);
  expect(load).not.toHaveBeenCalled();
  link.dispatchEvent(new Event("load"));
  await letters;
  expect(load).toHaveBeenCalledWith("600 24px Inter");
});

it("goes on without them when they do not come", async () => {
  sheet();
  const letters = loadLetters("600 24px Inter");
  await vi.advanceTimersByTimeAsync(5000);
  await letters;
  expect(load).not.toHaveBeenCalled();
});
