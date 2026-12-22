import { expect, it } from "vitest";
import { projects } from "../data/portfolio.data";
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
