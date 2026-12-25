import type { WebGLRenderer } from "three";
import { makeRooms, type Panel } from "../booth/studio";

/**
 * The room that the gold steel stands in: daylight from high up on the left
 * that fades towards the floor, and something warm and dark below.
 */
const ATRIUM: Panel[] = [
  [[46, 30], 3.4, "#fff6e8", [-10, 21, 20], true],
  [[60, 34], 1.15, "#efe0c4", [4, -2, 26], true],
  [[12, 40], 1.9, "#ffe9cc", [-26, 2, 10], true],
  [[8, 34], 1.3, "#f7e3c6", [26, 6, 10], true],
  [[60, 16], 0.5, "#8a5a2a", [0, -22, 16], true],
];

export const makeAtrium = (renderer: WebGLRenderer) => makeRooms(renderer, [[ATRIUM, "#2b2016"]])[0];
