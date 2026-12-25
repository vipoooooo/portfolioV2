import { KEEP, TAKES } from "./parts";

export type Phase = "idle" | "asking" | "posing" | "picking" | "styling" | "printing" | "done";
/** What can be heard, or must be done, after a step. */
export type News = "count" | "shoot" | "thaw" | "pick" | "print" | "land" | "done" | "stick";

/** All in seconds: before the first count, to change pose, and for one count. */
const LEAD = 1.4;
const POSE = 1.25;
const BEAT = 0.8;
const COUNTS = 3;
/** So long a photo stays on the screen before the mirror is back. */
export const FREEZE = 0.85;
/** The printer: how long it works, and when the paper starts to show. */
export const PRINT = 4;
const FEED = 1.3;
const FALL = 0.32;
/** The eye goes from one place to the next, and the print to the steel. */
const GLIDE = 1.05;
const FLY = 0.75;
const HOP = 0.24;
const FINE = 1 / 240;
const NEAR = 0.002;

const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
/** Where the eye stands in each phase; see `STOPS`. */
const STANDS: Record<Phase, number> = { idle: 0, asking: 1, posing: 1, picking: 1, styling: 1, printing: 2, done: 2 };

/** Everything in the cabin that happens, without how it looks or sounds. */
export class Run {
  phase: Phase = "idle";
  taken = 0;
  count = 0;
  /** Which photos get on the print, in the order in which they were picked. */
  picks: number[] = [];
  flash = 0;
  stop = 0;
  drop = 0;
  tilt = 0;
  /** How far the print sticks to the steel outside. */
  kept = 0;
  /** How far the printer is, from 0 to 1. */
  printed = 0;

  private readonly still: boolean;
  private clock = 0;
  private news: News[] = [];
  private glide = { from: 0, to: 0, since: GLIDE };
  private speed = 0;
  private swing = 0;
  private paper: "none" | "feeding" | "falling" | "lying" | "flying" | "kept" = "none";

  constructor(still = false) {
    this.still = still;
  }

  private go(phase: Phase) {
    this.phase = phase;
    this.clock = 0;
    const to = STANDS[phase];
    if (to === this.glide.to) return;
    this.glide = { from: this.stop, to, since: this.still ? GLIDE : 0 };
    if (this.still) this.stop = to;
  }

  /** Someone wants photos, and the browser is asked for the camera. */
  ask() {
    this.taken = this.count = 0;
    this.picks = [];
    this.go("asking");
  }
  start() {
    this.go("posing");
  }
  /** Back to the door. A print that already sticks outside stays there. */
  leave() {
    this.taken = this.count = this.flash = 0;
    this.picks = [];
    if (this.paper !== "kept") this.lose();
    this.go("idle");
  }
  private lose() {
    this.paper = "none";
    this.drop = this.tilt = this.speed = this.swing = this.kept = 0;
  }

  /** Puts a photo on the print, or takes it off. */
  pick(photo: number) {
    if (this.phase !== "picking") return;
    if (this.picks.includes(photo)) this.picks = this.picks.filter((one) => one !== photo);
    else if (this.picks.length < KEEP) this.picks = [...this.picks, photo];
  }
  get full() {
    return this.picks.length === KEEP;
  }
  style() {
    if (this.phase === "picking" && this.full) this.go("styling");
  }
  /** Back to the photos, or from the print back to its colours. */
  back() {
    if (this.phase === "styling") this.go("picking");
    if (this.phase === "done") this.go("styling");
  }
  print() {
    if (this.phase !== "styling") return;
    this.lose();
    this.printed = 0;
    this.go("printing");
    this.news.push("print");
  }
  /** Sticks the print to the steel outside, and steps back to see it there. */
  stick() {
    if (this.phase !== "done") return;
    this.paper = "flying";
    this.taken = 0;
    this.picks = [];
    this.go("idle");
  }

  get resting() {
    return (
      this.phase !== "posing" && this.phase !== "printing" && !this.news.length && !this.flash &&
      this.glide.since >= GLIDE && !["feeding", "falling", "flying"].includes(this.paper)
    );
  }

  step(seconds: number): News[] {
    for (let left = seconds; left > 1e-6; left -= FINE) this.fine(Math.min(left, FINE));
    const news = this.news;
    this.news = [];
    return news;
  }

  private fine(s: number) {
    this.clock += s;
    if (this.phase === "posing") this.pose();
    if (this.phase === "printing" && this.paper === "none") {
      this.printed = Math.min(this.clock / PRINT, 1);
      if (this.clock >= PRINT - FEED) this.paper = "feeding";
    }
    this.move(s);
    if (this.glide.since < GLIDE) {
      this.glide.since += s;
      this.stop = this.glide.from + (this.glide.to - this.glide.from) * inOut(Math.min(this.glide.since / GLIDE, 1));
    }
    this.flash *= Math.exp((this.still ? -4 : -9) * s);
    if (this.flash < NEAR) this.flash = 0;
  }

  private pose() {
    const since = this.clock - (this.taken ? POSE : LEAD);
    if (this.taken && this.clock >= FREEZE && this.clock - FINE < FREEZE) {
      this.news.push("thaw");
      if (this.taken === TAKES) {
        this.go("picking");
        this.news.push("pick");
        return;
      }
    }
    if (since < 0) return;
    const count = Math.max(COUNTS - Math.floor(since / BEAT), 0);
    if (count === this.count) return;
    this.count = count;
    if (count > 0) {
      this.news.push("count");
      return;
    }
    this.taken += 1;
    this.flash = this.still ? 0.35 : 1;
    this.clock = 0;
    this.news.push("shoot");
  }

  /** The paper: fed line by line, then it falls, hops, leans over; later it flies. */
  private move(s: number) {
    if (this.paper === "feeding") {
      const fed = Math.min((this.clock - (PRINT - FEED)) / (FEED - FALL), 1);
      this.printed = Math.min(this.clock / PRINT, 1);
      this.drop = (0.34 * (Math.floor(fed * 8) + Math.min(((fed * 8) % 1) * 2.4, 1))) / 8;
      if (fed === 1) this.paper = "falling";
    }
    if (this.paper === "falling") {
      this.printed = Math.min(this.clock / PRINT, 1);
      this.speed += 14 * s;
      this.drop += this.speed * s;
      if (this.drop >= 1) {
        this.drop = 1;
        if (this.tilt < 0.3 && this.speed > 0.5) this.news.push("land");
        this.speed *= -HOP;
        if (this.still || this.speed > -0.15) this.speed = 0;
      }
      const leans = this.drop > 0.9 || this.swing !== 0 ? 1 : 0;
      this.swing += ((leans - this.tilt) * 150 - this.swing * 15) * s;
      this.tilt += this.swing * s;
      if (this.still && this.drop === 1) [this.tilt, this.swing] = [1, 0];
      if (this.drop < 1 || this.speed !== 0 || Math.abs(1 - this.tilt) > NEAR || Math.abs(this.swing) > 0.02) return;
      this.tilt = this.printed = 1;
      this.paper = "lying";
      this.go("done");
      this.news.push("done");
    }
    if (this.paper !== "flying") return;
    // First the eye has to be outside again.
    const part = Math.min(Math.max((this.clock - (this.still ? 0 : GLIDE * 0.72)) / (this.still ? 0.01 : FLY), 0), 1);
    this.kept = part && Math.max(out(part), 0.001);
    if (part < 1) return;
    this.paper = "kept";
    this.news.push("stick");
  }
}
