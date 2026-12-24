import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import Desk from "./Desk";

const heightAt = (width: number) => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
  render(<Desk />);
  return parseFloat(screen.getByRole("group", { name: /Loose pieces/ }).style.height);
};

beforeEach(() => stubBrowser({ reducedMotion: true }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  restoreBrowser();
});

describe("Desk", () => {
  it.each([480, 590, 619, 760, 1130])("lies flat when it is %i px wide", (width) => {
    expect(heightAt(width)).toBeLessThan(width);
  });

  it.each([280, 335, 390])("stacks its two sides on a phone, %i px wide", (width) => {
    expect(heightAt(width)).toBeGreaterThan(width * 2);
  });
});
