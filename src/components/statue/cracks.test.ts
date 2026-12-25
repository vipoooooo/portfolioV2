import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Cracks, TOUGHNESS, type Blueprint, type Join } from "./cracks";

/** A row of pieces, 10 cm apart, each stuck to the next. */
const row = (count: number, area = 0.01): Join[] =>
  Array.from({ length: count - 1 }, (_, i) => [i, i + 1, area, i * 0.1 + 0.05, 0, 0, 1]);
const all = (count: number) => Array.from({ length: count }, (_, i) => i);
const at = (x: number, y = 0, z = 0) => ({ x, y, z });
const real: Blueprint = JSON.parse(
  readFileSync("src/assets/play/statue-pieces.json", "utf8")
);
const random = () => 0.5;

describe("cracks", () => {
  it("holds together until something hits it hard enough", () => {
    const cracks = new Cracks(5, row(5));
    expect(cracks.lumps(all(5))).toHaveLength(1);
    const { broke } = cracks.hit(all(5), at(0.05), 0.3 * TOUGHNESS * 0.01, random);
    expect(broke).toBe(false);
    expect(cracks.lumps(all(5))).toHaveLength(1);
  });

  it("breaks next to where it was hit, not at the far end", () => {
    const cracks = new Cracks(8, row(8));
    cracks.hit(all(8), at(0.05), 2.2 * TOUGHNESS * 0.01, random);
    const lumps = cracks.lumps(all(8));
    expect(lumps.length).toBeGreaterThan(1);
    expect(lumps.some((lump) => lump.includes(6) && lump.includes(7))).toBe(true);
    expect(lumps.some((lump) => lump.includes(0) && lump.includes(3))).toBe(false);
  });

  it("remembers earlier hits, so that light ones add up", () => {
    const cracks = new Cracks(3, row(3));
    let hits = 0;
    while (cracks.lumps(all(3)).length === 1 && hits < 50) {
      cracks.hit(all(3), at(0.05), 0.4 * TOUGHNESS * 0.01, random);
      hits++;
    }
    expect(hits).toBeGreaterThan(1);
    expect(hits).toBeLessThan(10);
    expect(cracks.wear(0)).toBeGreaterThan(cracks.wear(2) - 1e-9);
  });

  it("never spends more than the hit had, or than breaking it takes", () => {
    const cracks = new Cracks(8, row(8));
    expect(cracks.hit(all(8), at(0.3), 1.5, random).spent).toBeLessThanOrEqual(1.5 + 1e-6);
    const whole = 7 * 0.01 * TOUGHNESS;
    expect(cracks.hit(all(8), at(0.3), 1e6, random).spent).toBeLessThanOrEqual(whole + 1e-6);
    expect(cracks.lumps(all(8))).toHaveLength(8);
  });

  it("comes apart along weak joins first", () => {
    const joins = row(8);
    joins[3][6] = 0.4;
    const cracks = new Cracks(8, joins);
    while (cracks.lumps(all(8)).length < 2)
      cracks.hit(all(8), at(0.3), 0.3 * TOUGHNESS * 0.01, random);
    expect(cracks.lumps(all(8)).map(({ length }) => length)).toEqual([4, 4]);
  });

  it("leaves other lumps alone and can be mended", () => {
    const cracks = new Cracks(6, row(6));
    cracks.hit([0, 1, 2], at(0.4), 1e6, random);
    expect(cracks.lumps([3, 4, 5])).toHaveLength(1);
    expect(cracks.lumps([0, 1, 2])).toHaveLength(3);
    cracks.mend();
    expect(cracks.lumps(all(6))).toHaveLength(1);
    expect(cracks.wear(1)).toBe(0);
  });
});

describe("the bust's own pieces", () => {
  const count = real.pieces.length;

  it("is one connected statue of the right size", () => {
    const cracks = new Cracks(count, real.bonds);
    expect(cracks.lumps(all(count))).toHaveLength(1);
    expect(real.bonds.every(([, , area]) => area > 0)).toBe(true);
    for (const piece of all(count)) expect(cracks.wear(piece)).toBe(0);
    const litres = real.pieces.reduce((sum, { v }) => sum + v, 0) * 1000;
    expect(litres).toBeGreaterThan(22);
    expect(litres).toBeLessThan(24);
    expect(real.pieces.every(({ h }) => h.length >= 12 && h.length % 3 === 0)).toBe(true);
  });

  it("loses a few pieces to one good hit and needs several to be wrecked", () => {
    const cracks = new Cracks(count, real.bonds);
    const first = cracks.hit(all(count), at(0, 0.45, 0.12), 45, random);
    expect(first.broke).toBe(true);
    const sizes = () => cracks.lumps(all(count)).map((lump) => lump.length).sort((a, b) => b - a);
    expect(sizes().length).toBeGreaterThan(1);
    expect(sizes()[0]).toBeGreaterThan(count * 0.55);
    for (let i = 0; i < 6; i++)
      cracks.hit(all(count), at(0.05 * (i % 3) - 0.05, 0.1 + 0.05 * i, 0.1), 45, random);
    expect(sizes()[0]).toBeLessThan(count * 0.6);
  });

  it("fills the joins that broke with gold, and keeps that gold for good", () => {
    const gold = new Uint8Array(4);
    const cracks = new Cracks(5, row(5), gold);
    cracks.mend();
    expect([...gold]).toEqual([0, 0, 0, 0]);
    cracks.hit(all(5), at(0.05), 1.2 * TOUGHNESS * 0.01 * 2, random);
    const lumps = cracks.lumps(all(5));
    expect(lumps.length).toBeGreaterThan(1);
    const broken = [0, 1, 2, 3].filter(
      (i) => !lumps.some((lump) => lump.includes(i) && lump.includes(i + 1))
    );
    cracks.mend();
    for (const join of broken) expect(gold[join]).toBe(1);
    expect(gold[3]).toBe(0);
    const before = [...gold];
    cracks.mend();
    expect([...gold]).toEqual(before);
  });
});
