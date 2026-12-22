import { describe, expect, it } from "vitest";
import { parseAnswer } from "./parseAnswer";

describe("parseAnswer", () => {
  it("splits text, cards and follow-ups", () => {
    expect(
      parseAnswer(
        "Viphou designed it.\nCARDS: smartnas, eccc-website\nNEXT: What was hard? | Does Viphou code?"
      )
    ).toEqual({
      text: "Viphou designed it.",
      cards: ["smartnas", "eccc-website"],
      next: ["What was hard?", "Does Viphou code?"],
    });
  });

  it("returns plain text when the control lines are missing", () => {
    expect(parseAnswer("Just this.\nAnd this.")).toEqual({
      text: "Just this.\nAnd this.",
      cards: [],
      next: [],
    });
  });

  it("hides control lines while they are still arriving", () => {
    for (const end of ["\nC", "\nCAR", "\nCARDS", "\nCARDS: sma", "\n\nNEX"]) {
      expect(parseAnswer(`Hi.${end}`).text).toBe("Hi.");
    }
    expect(parseAnswer("Hi. CARDS: none").text).toBe("Hi.");
    expect(parseAnswer("CARDS: none").text).toBe("");
  });

  it("keeps a last line that only looks a little like one", () => {
    expect(parseAnswer("Hi.\nCars").text).toBe("Hi.\nCars");
    expect(parseAnswer("Hi.\nCall me").text).toBe("Hi.\nCall me");
  });

  it("ignores unknown project ids and keeps at most 3 cards and 2 follow-ups", () => {
    const answer = parseAnswer(
      `Hi.\nCARDS: billzone, filelog, smartnas, filelog, eccc-website\nNEXT: One? | Two? | Three?`
    );
    expect(answer.cards).toEqual(["filelog", "smartnas", "eccc-website"]);
    expect(answer.next).toEqual(["One?", "Two?"]);
    expect(parseAnswer(`Hi.\nNEXT: ${"x".repeat(200)}`).next).toEqual([]);
  });

  it("offers no follow-ups when there are none", () => {
    expect(parseAnswer("Hi.\nCARDS: none\nNEXT: none").next).toEqual([]);
    expect(parseAnswer("Hi.\nNEXT: None. | What next?").next).toEqual([
      "What next?",
    ]);
  });

  it("understands control lines written a little differently", () => {
    for (const [cards, next] of [
      ["Cards:", "Next:"],
      ["CARDS :", "NEXT :"],
      ["**Cards:**", "**Next**:"],
    ]) {
      expect(parseAnswer(`Hi.\n${cards} smartnas\n${next} Why?`)).toEqual({
        text: "Hi.",
        cards: ["smartnas"],
        next: ["Why?"],
      });
    }
    expect(parseAnswer("Here is what came next: a launch.").text).toBe(
      "Here is what came next: a launch."
    );
  });
});
