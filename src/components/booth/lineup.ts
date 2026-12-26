import { MathUtils, Vector3, type Camera } from "three";
import type { Frame } from "./gaze";
import { lineupFor } from "./lineupSize";
import { STRIP } from "./strip";

/** How long the strips take to come up, and to go home again, in seconds. */
const OPENS = 0.75;
const CLOSES = 0.5;
/** Each one sets off this much later than the one before it. */
const AFTER = 0.12;
/** So bright one is that stays here. */
const DIM = 0.3;
/** They leave the tray towards us first, and only then come up. */
const FORWARD = 2.6;
const NEAR = 0.004;

/** One strip on its way, or in the row. */
export interface Lifted {
  /** From the tray, 0, to the row, 1. */
  way: number;
  /** How bright it is, up to 1. */
  bright: number;
  /** Where it is in the row: 0 is the middle. */
  place: number;
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Where the middle of a strip is in the row, so near that it has just the size that it should. */
export const placeInRow = (camera: Camera, { x, y, wide, high }: Frame, width: number, height: number, count: number, place: number) => {
  const { step, middle, height: long } = lineupFor(width, height, count);
  const wall = new Vector3(x + ((place * step) / width) * wide, y + (0.5 - middle / height) * high, 0);
  // As large as this it would be on the wall; the rest comes from being closer.
  const part = STRIP.length / ((long / height) * high);
  return camera.position.clone().lerp(wall, part);
};

/** Between the tray and the row. */
export const between = (home: Vector3, row: Vector3, way: number) => {
  const t = ease(way);
  const out = home.clone().setZ(home.z + FORWARD);
  return home.clone().multiplyScalar((1 - t) ** 2).addScaledVector(out, 2 * t * (1 - t)).addScaledVector(row, t * t);
};
export const straighten = ease;

/** The strips held up in the dark, to choose which ones to keep. */
export class Lineup {
  /** From 0, all in the tray, to 1, all in the row. */
  open = 0;
  to: 0 | 1 = 0;
  /** Which papers are in it, from the left to the right. */
  slots: number[] = [];
  chosen = new Set<number>();
  private bright = new Map<number, number>();
  private readonly still: boolean;

  constructor(still = false) {
    this.still = still;
  }

  /** All of them are chosen at first. */
  show(slots: number[]) {
    this.slots = slots;
    this.chosen = new Set(slots);
    this.bright = new Map(slots.map((slot) => [slot, 1]));
    this.to = 1;
  }
  toggle(slot: number) {
    if (!this.to || !this.slots.includes(slot)) return;
    if (!this.chosen.delete(slot)) this.chosen.add(slot);
  }
  close() {
    this.to = 0;
  }

  /** How dark the room is. */
  get dark() {
    return ease(this.open);
  }
  /** Null for one that is not in the row. */
  at(slot: number): Lifted | null {
    const i = this.slots.indexOf(slot);
    if (i < 0 || !this.open) return null;
    const latest = AFTER * (this.slots.length - 1);
    return {
      way: MathUtils.clamp((this.open - i * AFTER) / (1 - latest), 0, 1),
      bright: this.bright.get(slot) ?? 1,
      place: i - (this.slots.length - 1) / 2,
    };
  }
  private goal(slot: number) {
    return !this.to || this.chosen.has(slot) ? 1 : DIM;
  }
  get resting() {
    return this.open === this.to && this.slots.every((slot) => this.bright.get(slot) === this.goal(slot));
  }

  step(seconds: number) {
    const way = this.still ? 1 : seconds / (this.to ? OPENS : CLOSES);
    this.open = this.to ? Math.min(this.open + way, 1) : Math.max(this.open - way, 0);
    const pace = this.still ? 1 : 1 - Math.exp(-14 * seconds);
    for (const slot of this.slots) {
      const [from, to] = [this.bright.get(slot) ?? 1, this.goal(slot)];
      const next = from + (to - from) * pace;
      this.bright.set(slot, Math.abs(next - to) < NEAR ? to : next);
    }
  }
}
