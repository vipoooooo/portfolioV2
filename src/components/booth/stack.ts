/** So many strips fit in the tray next to each other. */
export const HOLDS = 3;

/** One strip in the tray. */
export interface Paper {
  /** How far it has come through the top, from 0 to 1. 0 is not there. */
  drop: number;
  /** Beside the middle of the tray, and how it leans. */
  x: number;
  lean: number;
  /** How many strips stand in front of it. */
  depth: number;
}

/** Where they stand, from the back on the left to the front on the right: like cards in a hand, so that each one is seen. */
const PLACES: [x: number, lean: number][][] = [
  [[0.04, -0.112]],
  [[-0.24, 0.07], [0.24, -0.07]],
  [[-0.26, 0.075], [0, -0.004], [0.26, -0.075]],
];
const NEAR = 0.0008;

/** The strips in the tray: which are there, and which one stands in front. */
export class Stack {
  readonly papers: Paper[] = Array.from({ length: HOLDS }, () => ({ drop: 0, x: 0, lean: 0, depth: 0 }));
  /** Which papers are there: from the front to the back, and from old to new. */
  order: number[] = [];
  private age: number[] = [];
  private falling: number | null = null;
  private readonly still: boolean;

  constructor(still = false) {
    this.still = still;
  }

  get front(): number | null {
    return this.order[0] ?? null;
  }

  /** When the tray is full, the oldest one is pulled out through the top. */
  makeRoom() {
    if (this.age.length === HOLDS) this.leaving = { slot: this.age[0], speed: 0 };
  }

  /** From the oldest to the newest. */
  get byAge() {
    return [...this.age];
  }

  /** A new one is about to come, in front of the others. Says on which paper. */
  add() {
    const free = this.papers.findIndex((_, slot) => !this.order.includes(slot));
    const slot = free < 0 ? this.age[0] : free;
    const others = (list: number[]) => list.filter((one) => one !== slot);
    this.order = [slot, ...others(this.order)];
    this.age = [...others(this.age), slot];
    this.falling = slot;
    this.leaving = null;
    const [x, lean] = this.placeOf(slot);
    Object.assign(this.papers[slot], { drop: 0, x, lean: 0, depth: 0 });
    this.order.forEach((one, i) => (this.papers[one].depth = i));
    this.lean = lean;
    return slot;
  }
  private lean = 0;
  private leaving: { slot: number; speed: number } | null = null;

  /** The one that comes falls as the session says, and then leans over. */
  follow(drop: number, tilt: number) {
    if (this.falling === null) return;
    Object.assign(this.papers[this.falling], { drop, lean: this.lean * tilt });
  }

  land() {
    this.follow(1, 1);
    this.falling = null;
  }

  /** Puts one in front of the others. */
  bring(slot: number) {
    if (!this.order.includes(slot) || this.falling !== null) return;
    this.order = [slot, ...this.order.filter((one) => one !== slot)];
    this.sort();
  }

  /** Someone took it out for good. */
  remove(slot: number) {
    if (!this.order.includes(slot) || this.falling === slot) return;
    const others = (list: number[]) => list.filter((one) => one !== slot);
    [this.order, this.age] = [others(this.order), others(this.age)];
    this.papers[slot].drop = 0;
    this.sort();
  }

  get resting() {
    return this.falling === null && !this.leaving && this.order.every((slot) => {
      const [x, lean] = this.placeOf(slot);
      return this.papers[slot].x === x && this.papers[slot].lean === lean;
    });
  }

  step(seconds: number) {
    if (this.leaving) {
      const paper = this.papers[this.leaving.slot];
      this.leaving.speed += 9 * seconds;
      paper.drop = this.still ? 0 : Math.max(paper.drop - this.leaving.speed * seconds, 0);
      if (!paper.drop) {
        const others = (list: number[]) => list.filter((slot) => slot !== this.leaving!.slot);
        [this.order, this.age] = [others(this.order), others(this.age)];
        this.sort();
        this.leaving = null;
      }
    }
    // The others move aside when one more lands among them.
    const pace = this.still ? 1 : 1 - Math.exp(-11 * seconds);
    for (const slot of this.order) {
      if (slot === this.falling) continue;
      const paper = this.papers[slot];
      const toward = (from: number, to: number) => (Math.abs(to - from) < NEAR ? to : from + (to - from) * pace);
      const [x, lean] = this.placeOf(slot);
      [paper.x, paper.lean] = [toward(paper.x, x), toward(paper.lean, lean)];
    }
  }

  private sort() {
    this.order.forEach((slot, i) => (this.papers[slot].depth = i));
  }

  private placeOf(slot: number) {
    return PLACES[this.order.length - 1][this.order.length - 1 - this.order.indexOf(slot)];
  }
}
