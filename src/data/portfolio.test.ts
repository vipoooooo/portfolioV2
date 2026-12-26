/// <reference types="node" />
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { answers, starters } from "./answers.data";
import { about, hello, jobs, projects } from "./portfolio.data";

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

  it("says for each project what came of it", () => {
    for (const { facts } of projects)
      expect(facts.map(({ label }) => label)).toEqual(["Role", "Team", "Timeline", "Result"]);
  });

  it("shows no picture twice in one project", () => {
    for (const project of projects) {
      const pictures = JSON.stringify(project).match(/\/(work|projects)\/[^"]+\.(webp|jpg)/g) ?? [];
      expect(new Set(pictures).size).toBe(pictures.length);
    }
  });

  it("calls the present job the same everywhere", () => {
    expect(jobs[0].role).toBe("UXUI designer");
    expect(hello.title).toMatch(/UXUI\sdesigner/i);
    expect(about.text[0]).toContain("UXUI designer");
  });

  it("never mentions BillZone", () => {
    expect(everything).not.toMatch(/billzone/i);
  });
});
