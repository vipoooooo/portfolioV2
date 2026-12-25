import type { Hands } from "./time";

/** The hands of every clock in a shop window: eight past ten. */
const SHOP: Hands = { hour: 10.14 / 12, minute: 8.4 / 60, second: 25 / 60 };
/** How long they take from there to the right time, in seconds. */
const RUN = 1.4;
/** How far it can be turned, and how far a finger must go for that. */
const MOST = 0.85;
const DRAG = 0.0075;
/** How far it looks after the mouse. */
const LEAN = 0.1;

const ease = (t: number) => 1 - (1 - t) ** 4;
/** The shorter way round from one place on the dial to another. */
const way = (from: number, to: number) => ((to - from + 1.5) % 1) - 0.5;

/** How the clock moves, apart from telling the time. */
export class Motion {
  turn = 0;
  private speed = 0;
  private lean = 0;
  private held: number | null = null;
  private since = 0;
  private readonly still: boolean;

  constructor(still = false) {
    this.still = still;
    if (still) this.since = RUN;
  }

  /** Nothing moves but the hands, which only tell the time. */
  get resting() {
    return this.since >= RUN && this.held === null && this.speed === 0 && this.turn === this.lean;
  }

  /** Where the mouse is: -1 on the left, 1 on the right, 0 when it is gone. */
  look(side: number) {
    this.lean = this.still ? 0 : LEAN * side;
  }

  hold() {
    this.held = this.turn;
  }

  /** `far` is how far the finger has gone since then, in pixels. */
  drag(far: number) {
    if (this.held === null) return;
    // It gets harder to turn the further it goes.
    this.turn = MOST * Math.tanh((this.held + far * DRAG) / MOST);
  }

  release() {
    this.held = null;
    if (this.still) this.turn = 0;
  }

  step(seconds: number) {
    this.since += seconds;
    if (this.held !== null || this.still) return;
    // Small steps, or a slow computer would shake it.
    for (let left = Math.min(seconds, 0.1); left > 0; left -= 0.004) {
      const part = Math.min(left, 0.004);
      this.speed += (110 * (this.lean - this.turn) - 17 * this.speed) * part;
      this.turn += this.speed * part;
    }
    if (Math.abs(this.lean - this.turn) < 1e-4 && Math.abs(this.speed) < 1e-3) {
      this.turn = this.lean;
      this.speed = 0;
    }
  }

  /** The hands on their way to the time that it is. */
  hands(now: Hands): Hands {
    if (this.since >= RUN) return now;
    const left = 1 - ease(this.since / RUN);
    const between = (hand: keyof Hands) => now[hand] - way(SHOP[hand], now[hand]) * left;
    return { hour: between("hour"), minute: between("minute"), second: between("second") };
  }
}
