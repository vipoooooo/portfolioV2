/** How long the room light takes to go, and the lamps to come on, in seconds. */
export const FALL = 0.35;
export const WAIT = 0.3;
export const WARM = 0.55;

const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * From day to night and back, the same for every scene: first the light in the
 * room goes out, and a moment later the spotlight warms up. In the morning both
 * change at once. It can be turned around at any time.
 */
export class Evening {
  /** How dark the room is, and how bright the spotlight, both from 0 to 1. */
  dark: number;
  lamp: number;
  private night: boolean;
  private readonly still: boolean;
  private since = Infinity;
  private from = { dark: 0, lamp: 0 };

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
    this.from = { dark: this.dark, lamp: this.lamp };
    this.since = 0;
    if (this.still) this.step(FALL + WAIT + WARM);
  }

  step(seconds: number) {
    if (this.resting) return;
    this.since += seconds;
    const to = this.night ? 1 : 0;
    const part = (wait: number, long: number) => ease(Math.min(Math.max((this.since - wait) / long, 0), 1));
    const [fall, warm] = [part(0, FALL), part(this.night ? WAIT : 0, this.night ? WARM : FALL)];
    this.dark = this.from.dark + (to - this.from.dark) * fall;
    this.lamp = this.from.lamp + (to - this.from.lamp) * warm;
    if (fall === 1 && warm === 1) this.since = Infinity;
  }
}
