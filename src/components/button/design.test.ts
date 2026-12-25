import { describe, expect, it } from "vitest";
import { boxOf, COLOURS, FIRST, inkOn, nameOf, SOUNDS, stepOf, type Design } from "./design";
import { settles, springAt, toLinear } from "./spring";
import { makeCode } from "./code";

const design = (change: Partial<Design>): Design => ({ ...FIRST, ...change });
/** The contrast between two colours, as WCAG counts it. */
const contrast = (a: string, b: string) => {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const part = parseInt(hex.slice(i, i + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

describe("what the knobs say", () => {
  it("names every setting in words people use", () => {
    expect(nameOf(design({ round: 1 }), "round")).toBe("Full");
    expect(nameOf(design({ round: 0 }), "round")).toBe("None");
    expect(nameOf(design({ round: 0.4 }), "round")).toBe("40%");
    expect(nameOf(design({ bounce: 0.35 }), "bounce")).toBe("0.35");
    expect(nameOf(design({ size: 52 }), "size")).toBe("52 px");
    expect(nameOf(design({ colour: 0 }), "colour")).toBe("Coral");
    expect(nameOf(design({ sound: "wood" }), "sound")).toBe("Wood");
  });

  it("clicks at every mark around a knob, and at every colour", () => {
    expect(stepOf(design({ round: 0 }), "round")).toBe(0);
    expect(stepOf(design({ round: 1 }), "round")).toBe(10);
    expect(stepOf(design({ colour: 3 }), "colour")).toBe(3);
  });

  it("is fully round when the corners are half its height", () => {
    const { height, radius } = boxOf(design({ round: 1, size: 60 }));
    expect(height).toBe(60);
    expect(radius).toBe(30);
    expect(boxOf(design({ round: 0 })).radius).toBe(0);
  });

  it("keeps the words readable on every colour", () => {
    for (const { hex } of COLOURS) expect(contrast(hex, inkOn(hex)), hex).toBeGreaterThan(3.2);
  });
});

describe("the spring", () => {
  it("starts at rest and ends where it should", () => {
    for (const bounce of [0, 0.35, 0.8]) {
      expect(springAt(bounce, 0)).toBeCloseTo(0);
      expect(springAt(bounce, settles(bounce))).toBeCloseTo(1, 1);
    }
  });

  it("goes past its place only with bounce, and further with more of it", () => {
    const highest = (bounce: number) =>
      Math.max(...Array.from({ length: 400 }, (_, i) => springAt(bounce, i / 200)));
    expect(highest(0)).toBeLessThanOrEqual(1);
    expect(highest(0.35)).toBeGreaterThan(1.03);
    expect(highest(0.8)).toBeGreaterThan(highest(0.35) + 0.2);
  });

  it("becomes a curve that style sheets understand", () => {
    const curve = toLinear(0.35);
    expect(curve).toMatch(/^linear\(0, [\d., -]+, 1\)$/);
    expect(curve.length).toBeLessThan(400);
  });
});

describe("the code to take home", () => {
  /** Puts the code on a page and runs it, as someone would. */
  const paste = (code: string) => {
    const page = document.createElement("div");
    page.innerHTML = code;
    const button = page.querySelector("button")!;
    const style = page.querySelector("style")!.textContent!;
    const script = page.querySelector("script")!.textContent!;
    return { button, style, script };
  };

  it("is a real button with the settings of the machine", () => {
    const { button, style } = paste(makeCode(design({ round: 1, size: 52, colour: 0, bounce: 0.35 })));
    expect(button.type).toBe("button");
    expect(button.textContent).toBe("Press me");
    expect(style).toContain("height: 52px");
    expect(style).toContain("border-radius: 26px");
    expect(style).toContain(COLOURS[0].hex);
    expect(style).toContain(toLinear(0.35));
    expect(style).toContain("prefers-reduced-motion");
    expect(style).toContain(":focus-visible");
  });

  it("runs, and brings the chosen sound", () => {
    const scripts = SOUNDS.map((sound) => paste(makeCode(design({ sound }))).script);
    for (const script of scripts) expect(() => new Function(script)).not.toThrow();
    expect(new Set(scripts).size).toBe(SOUNDS.length);
  });
});
