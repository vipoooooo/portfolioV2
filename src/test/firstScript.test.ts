// @vitest-environment node
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { expect, it } from "vitest";

const ENDS = ["", ".ts", ".tsx"];
const find = (from: string, name: string) => {
  if (!name.startsWith(".")) return name;
  const path = resolve(dirname(from), name);
  return ENDS.map((end) => path + end).find((one) => existsSync(one) && statSync(one).isFile()) ?? path;
};

/** The imports that stay when the types are gone. */
const importsOf = (file: string) =>
  [...readFileSync(file, "utf8").matchAll(/^(?:import|export)\s+(?!type\b)([^;]*?\sfrom\s+)?"([^"]+)"/gm)].map(([, , name]) => find(file, name));

it("does not make visitors wait for the 3D code before they see the page", () => {
  const cameFrom = new Map<string, string | null>([[resolve("src/main.tsx"), null]]);
  const heavy: string[] = [];
  for (const [file] of cameFrom) {
    if (/^(three|@dimforge)/.test(file)) {
      const way = [file];
      for (let one = cameFrom.get(file); one; one = cameFrom.get(one)) way.push(relative(".", one));
      heavy.push(way.join(" <- "));
    }
    if (!/\.tsx?$/.test(file)) continue;
    for (const next of importsOf(file)) if (!cameFrom.has(next)) cameFrom.set(next, file);
  }
  expect(cameFrom.size).toBeGreaterThan(80);
  expect(heavy).toEqual([]);
});
