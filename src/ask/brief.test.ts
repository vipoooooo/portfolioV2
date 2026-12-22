import { expect, it } from "vitest";
import { about, education, jobs, projects } from "../data/portfolio.data";
import { buildBrief } from "./brief";

it("includes every project's facts and never mentions BillZone or he/him", () => {
  const brief = buildBrief();
  for (const project of projects) {
    expect(brief).toContain(`[${project.id}] ${project.name}`);
    for (const fact of project.facts) expect(brief).toContain(fact.value);
    for (const section of project.sections) {
      expect(brief).toContain(section.text);
    }
  }
  expect(brief).toMatch(/^NEXT: .*, or none$/m);
  expect(brief).toContain("ABA Bank");
  expect(brief).not.toMatch(/billzone|\b(he|him|his)\b/i);
});

it("tells the AI not to upgrade Viphou's role", () => {
  expect(buildBrief()).toContain(
    "Give Viphou's role exactly as the facts do. Never say or suggest that they led, helped lead, managed or did something alone unless the facts say so."
  );
});

it("tells the AI about every job, the degree and what Viphou cares about", () => {
  const brief = buildBrief();
  for (const { when, where, role } of [...jobs, ...education]) {
    expect(brief).toContain(`${when}, ${where}, ${role}`);
  }
  for (const text of [about.title, ...about.text]) {
    expect(brief).toContain(text);
  }
});
