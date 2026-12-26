import { describe, expect, it } from "vitest";
import { ACROSS, Cloth, DOWN, LONG, POINTS } from "./cloth";

const ROW = ACROSS + 1;
const point = (cloth: Cloth, i: number, j: number) => cloth.at.slice((j * ROW + i) * 3, (j * ROW + i) * 3 + 3);
const blow = (cloth: Cloth, seconds: number, each = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    cloth.step(1 / 60);
    each();
  }
};
const middle = (cloth: Cloth, axis: number) => {
  let sum = 0;
  for (let k = 0; k < POINTS; k++) sum += cloth.at[k * 3 + axis];
  return sum / POINTS;
};

describe("Cloth", () => {
  it("hangs by its two corners, and stays in one piece near them", () => {
    const cloth = new Cloth();
    blow(cloth, 5, () => {
      expect([...point(cloth, 0, 0).slice(0, 2)]).toEqual([0, 0.5]);
      expect([...point(cloth, 0, DOWN).slice(0, 2)]).toEqual([0, -0.5]);
      const [x, y, z] = point(cloth, ACROSS, 0);
      expect(Math.hypot(x, y - 0.5, z)).toBeLessThan(LONG * 1.1);
    });
  });

  it("flies out in the wind and never stops moving", () => {
    const cloth = new Cloth();
    blow(cloth, 3);
    expect(middle(cloth, 0)).toBeGreaterThan(LONG * 0.4);
    const free: number[] = [];
    blow(cloth, 3, () => free.push(point(cloth, ACROSS, DOWN / 2)[2]));
    expect(Math.max(...free) - Math.min(...free)).toBeGreaterThan(0.15);
  });

  it("lifts when it is moved down, and sinks when it is moved up", () => {
    const [down, up] = [new Cloth(), new Cloth()];
    down.carry(0, -8);
    up.carry(0, 8);
    blow(down, 1);
    blow(up, 1);
    expect(middle(down, 1)).toBeGreaterThan(middle(up, 1) + 0.1);
  });

  it("does not tear, however wildly the mouse moves or however long the page slept", () => {
    const cloth = new Cloth();
    for (let i = 0; i < 300; i++) {
      cloth.carry(i % 2 ? 900 : -900, i % 3 ? 900 : -900);
      cloth.step(i === 100 ? 60 : 1 / 60);
    }
    expect(cloth.at.every((value) => Math.abs(value) < 2)).toBe(true);
  });
});
