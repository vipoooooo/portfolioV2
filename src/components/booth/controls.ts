import { FILMS } from "./films";
import type { PartName } from "./places";

/** What the panel looks like at one moment. Parts go from 0 to 1. */
export interface Panel {
  /** How far the dial is turned. */
  knob: number;
  /** How far each part is pushed in. */
  pushed: Partial<Record<PartName, number>>;
  /** How brightly the key for saving burns. */
  save: number;
}

/** From one film to the next, clockwise. */
export const NOTCH = (-2 * Math.PI) / FILMS.length;
const NEAR = 0.002;

/** Everything on the panel that moves or glows, without how it looks. */
export class Controls implements Panel {
  film: number;
  knob: number;
  pushed: Panel["pushed"] = {};
  save = 0;
  /** The part that a finger is on. */
  held: PartName | null = null;

  private readonly still: boolean;
  /** Where the knob is going. It may go around more than once. */
  private goal: number;
  private lit = 0;

  constructor(film: number, still = false) {
    this.film = film;
    this.still = still;
    this.knob = this.goal = film * NOTCH;
  }

  /** Turns the dial by so many films. */
  turn(by: number) {
    this.goal += by * NOTCH;
    this.film = (((this.film + by) % FILMS.length) + FILMS.length) % FILMS.length;
    if (this.still) this.knob = this.goal;
  }

  /** Turns it to one film, the short way around. */
  turnTo(film: number) {
    const all = FILMS.length;
    this.turn(((film - this.film + 1.5 * all) % all) - all / 2);
  }

  /** The key for saving glows while it can be used. */
  light(save: boolean) {
    this.lit = save ? 1 : 0;
  }

  get resting() {
    return (
      (!this.held || this.pushed[this.held] === 1) && this.knob === this.goal && this.save === this.lit &&
      Object.entries(this.pushed).every(([name, far]) => far === (name === this.held ? 1 : 0))
    );
  }

  step(seconds: number) {
    const toward = (from: number, to: number, pace: number) => {
      const next = to + (from - to) * Math.exp(-pace * seconds);
      return Math.abs(next - to) < NEAR ? to : next;
    };
    // Quick, and it stops firmly, as a dial with notches does.
    this.knob = toward(this.knob, this.goal, 26);
    this.save = toward(this.save, this.lit, 14);
    if (this.held) this.pushed[this.held] ??= 0;
    for (const name of Object.keys(this.pushed) as PartName[])
      this.pushed[name] = toward(this.pushed[name]!, name === this.held ? 1 : 0, name === this.held ? 70 : 24);
  }
}
