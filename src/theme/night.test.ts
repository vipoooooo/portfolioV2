import { afterEach, describe, expect, it, vi } from "vitest";
import { isNight, onNight, setNight, wantsDay } from "./night";

afterEach(() => {
  setNight(false);
  vi.restoreAllMocks();
});

describe("night", () => {
  it("remembers only that someone turned the light on", () => {
    setNight(true);
    expect(isNight()).toBe(true);
    expect(document.documentElement.dataset.light).toBe("off");
    expect(wantsDay()).toBe(false);
    setNight(false);
    expect(document.documentElement.dataset.light).toBeUndefined();
    expect(wantsDay()).toBe(true);
    setNight(true);
    expect(localStorage.getItem("light")).toBeNull();
  });

  it("tells only about changes, and only those who still listen", () => {
    const listen = vi.fn();
    const stop = onNight(listen);
    setNight(false);
    expect(listen).not.toHaveBeenCalled();
    setNight(true);
    expect(listen).toHaveBeenCalledOnce();
    stop();
    setNight(false);
    expect(listen).toHaveBeenCalledOnce();
  });

  it("works where nothing can be stored", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("no");
    });
    setNight(true);
    expect(isNight()).toBe(true);
  });
});
