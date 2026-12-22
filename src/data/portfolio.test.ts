/// <reference types="node" />
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { answers, starters } from "./answers.data";
import { projects } from "./portfolio.data";

const everything = JSON.stringify({ projects, answers, starters });

describe("portfolio content", () => {
  it("has an answer for every question the site can suggest", () => {
    const asked = [
      ...starters,
      ...projects.flatMap((project) => project.suggested),
      ...Object.values(answers).flatMap((answer) => answer.next),
    ];
    expect(asked.length).toBeGreaterThan(10);
    expect(asked.filter((question) => !answers[question])).toEqual([]);
  });

  it("only points answers at real projects", () => {
    const ids = projects.map((project) => project.id);
    const cards = Object.values(answers).flatMap((answer) => answer.cards);
    expect(cards.filter((id) => !ids.includes(id))).toEqual([]);
  });

  it("points at files that exist", () => {
    const files = everything.match(/\/(work|projects)\/[^"]+/g) ?? [];
    expect(files.length).toBeGreaterThan(20);
    expect(files.filter((file) => !existsSync(`public${file}`))).toEqual([]);
  });

  it("never mentions BillZone", () => {
    expect(everything).not.toMatch(/billzone/i);
  });
});
