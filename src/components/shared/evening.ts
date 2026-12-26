/** How long the room light takes to go, and the lamps to come on, in seconds. */
export const FALL = 0.35;
export const WAIT = 0.3;
export const WARM = 0.55;

/**
 * A lamp that is off at night still counts as one: the graphics card would have
 * to get ready anew without it, and hold up the scroll.
 */
export const OFF = 0.0001;

const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * From day to night and back, the same for every scene: first the light in the
 * room goes out, and a moment later the spotlight warms up. In the morning both
 * change at once. At night the spotlight alone can go off and on again, too. It
 * can all be turned around at any time.
 */
export class Evening {
  /** How dark the room is, and how bright the spotlight, both from 0 to 1. */
  dark: number;
  lamp: number;
  private night: boolean;
  private lit = true;
  private readonly still: boolean;
  private since = Infinity;
  private from = { dark: 0, lamp: 0 };
  /** How long the spotlight waits for the room to be dark. */
  private wait = 0;

  constructor(night: boolean, still = false) {
    this.night = night;
    this.still = still;
    this.dark = this.lamp = night ? 1 : 0;
  }

  /** Nothing changes any more, so nothing needs to be drawn for it. */
  get resting() {
    return this.since === Infinity;
  }

  turn(night: boolean) {
    if (night === this.night) return;
    this.night = night;
    this.start(night ? WAIT : 0);
  }

  /** Whether the spotlight is on at night. */
  shine(lit: boolean) {
    if (lit === this.lit) return;
    this.lit = lit;
    if (this.night) this.start(0);
  }

  step(seconds: number) {
    if (this.resting) return;
    this.since += seconds;
    const dark = this.night ? 1 : 0;
    const lamp = !this.night ? 0 : this.lit ? 1 : OFF;
    const part = (wait: number, long: number) => ease(Math.min(Math.max((this.since - wait) / long, 0), 1));
    const [fall, warm] = [part(0, FALL), part(this.wait, lamp > this.from.lamp ? WARM : FALL)];
    this.dark = this.from.dark + (dark - this.from.dark) * fall;
    this.lamp = this.from.lamp + (lamp - this.from.lamp) * warm;
    if (fall < 1 || warm < 1) return;
    [this.dark, this.lamp, this.since] = [dark, lamp, Infinity];
  }

  private start(wait: number) {
    this.from = { dark: this.dark, lamp: this.lamp };
    this.wait = wait;
    this.since = 0;
    if (this.still) this.step(Infinity);
  }
}
