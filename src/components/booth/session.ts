import { SHOTS } from "./parts";

/** `ready`: the glass is a mirror, until someone presses once more. */
export type Phase = "idle" | "asking" | "ready" | "posing" | "printing" | "done";
/** What can be heard, or must be done, after a step. */
export type News = "press" | "count" | "shoot" | "thaw" | "print" | "land" | "done";

/** All in seconds: before the first count, to change pose, and for one count. */
const LEAD = 0.9;
const POSE = 1.2;
const BEAT = 0.8;
const COUNTS = 3;
/** So long a photo stays on the glass before the mirror is back. */
const FREEZE = 0.75;
/** After the last photo: when the printer starts, and how long it takes. */
const START = 0.9;
export const PRINT = 4;
/** The paper shows for the last part of it, and then falls. */
const FEED = 1.1;
const FALL = 0.36;
const FED = 0.2;
const GLIDE = 1.15;
/** How firmly the view goes on after a finger let go of it. */
const FIRM = 110;
/** How much of its speed the paper keeps when it lands. */
const HOP = 0.22;
const PULL = (2 * (1 - FED)) / FALL ** 2;
/** Work is done in steps this short, so that the paper lands softly. */
const FINE = 1 / 240;
const NEAR = 0.002;

const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Everything in the booth that happens, without how it looks or sounds. */
export class Session {
  phase: Phase = "idle";
  /** How many photos there are, and the number that is counted now, or 0. */
  taken = 0;
  count = 0;
  /** From 0 to 1, as in `Show`. */
  pressed = 0;
  flash = 0;
  focus = 0;
  live = 0;
  strip = 0;
  tilt = 0;
  lamps = Array<number>(SHOTS).fill(0);
  /** A finger is on the button. */
  held = false;

  private readonly still: boolean;
  private clock = 0;
  /** The clock one step ago, so that each moment comes once only. */
  private before = 0;
  private news: News[] = [];
  private glide = { from: 0, to: 0, since: GLIDE };
  /** So fast the view moves after a finger let go, or null when nobody pushed it. */
  private push: number | null = null;
  private speed = 0;
  private swing = 0;
  private paper: "none" | "feeding" | "falling" | "still" = "none";

  constructor(still = false) {
    this.still = still;
  }

  press() {
    this.held = true;
    this.news.push("press");
  }

  /** Someone wants photos, and the browser is asked for the camera. */
  ask() {
    this.phase = "asking";
    this.taken = 0;
    this.look(0);
    // What was printed before stays in the tray, and is no longer this one.
    this.paper = "none";
    this.strip = this.tilt = this.speed = this.swing = 0;
  }

  /** The camera is on, and nothing is counted yet. */
  sit() {
    this.phase = "ready";
  }

  start() {
    this.phase = "posing";
    this.clock = this.taken = this.count = 0;
  }

  /** The stop that the view is at, or goes to: the camera, 0, or the tray, 1. */
  get stop() {
    return this.glide.to;
  }

  /** A finger holds the view. */
  drag(focus: number) {
    this.push = null;
    this.focus = focus;
    this.glide = { from: focus, to: this.glide.to, since: GLIDE };
  }

  /** The view goes on to a stop by itself, as fast as it was pushed. */
  go(to: number, speed = 0) {
    this.glide = { from: this.focus, to, since: GLIDE };
    this.push = this.still ? null : speed;
    if (this.still) this.focus = to;
  }

  /** Back to how it was before the press. What was printed stays. */
  cancel() {
    this.phase = "idle";
    this.clock = this.taken = this.count = this.flash = 0;
  }

  /** The last strip was thrown away, so it is as on the first day. */
  empty() {
    if (this.phase === "done") this.phase = "idle";
    this.taken = 0;
  }

  get resting() {
    return (
      this.phase !== "ready" && this.phase !== "posing" && this.phase !== "printing" && !this.news.length && !this.flash &&
      this.glide.since >= GLIDE && this.push === null && (this.paper === "none" || this.paper === "still") && this.live === 0 &&
      this.pressed === (this.held ? 1 : 0) && this.lamps.every((lamp, i) => lamp === (i < this.taken ? 1 : 0))
    );
  }

  step(seconds: number): News[] {
    for (let left = seconds; left > 1e-6; left -= FINE) this.fine(Math.min(left, FINE));
    const news = this.news;
    this.news = [];
    return news;
  }

  private look(to: number) {
    if (to === this.glide.to) return;
    this.push = null;
    this.glide = { from: this.focus, to, since: this.still ? GLIDE : 0 };
    if (this.still) this.focus = to;
  }

  private fine(s: number) {
    const toward = (from: number, to: number, pace: number) => {
      const next = to + (from - to) * Math.exp(-pace * s);
      return Math.abs(next - to) < NEAR ? to : next;
    };
    this.before = this.clock;
    this.clock += s;
    if (this.phase === "posing") this.pose();
    if (this.phase === "printing") this.print();
    this.move(s);
    if (this.glide.since < GLIDE) {
      this.glide.since += s;
      const part = inOut(Math.min(this.glide.since / GLIDE, 1));
      this.focus = this.glide.from + (this.glide.to - this.glide.from) * part;
    }
    if (this.push !== null) {
      this.push += (FIRM * (this.glide.to - this.focus) - 2 * Math.sqrt(FIRM) * this.push) * s;
      this.focus += this.push * s;
      if (Math.abs(this.glide.to - this.focus) < 0.0005 && Math.abs(this.push) < 0.005) [this.focus, this.push] = [this.glide.to, null];
    }
    this.pressed = toward(this.pressed, this.held ? 1 : 0, this.held ? 70 : 24);
    // Bright at once, and gone softly. Softer still for those who asked.
    this.flash = toward(this.flash, 0, this.still ? 4 : 9);
    const seen = this.phase === "ready" || this.phase === "posing" || (this.phase === "printing" && this.clock < START);
    this.live = toward(this.live, seen ? 1 : 0, 7);
    this.lamps = this.lamps.map((lamp, i) => toward(lamp, i < this.taken ? 1 : 0, 14));
  }

  private pose() {
    const since = this.clock - (this.taken ? POSE : LEAD);
    if (this.taken && this.clock >= FREEZE && this.before < FREEZE) this.news.push("thaw");
    if (since < 0) return;
    const count = COUNTS - Math.floor(since / BEAT);
    if (count === this.count) return;
    this.count = Math.max(count, 0);
    if (count > 0) {
      this.news.push("count");
      return;
    }
    this.taken += 1;
    this.flash = this.still ? 0.35 : 1;
    this.clock = 0;
    this.news.push("shoot");
    if (this.taken === SHOTS) this.phase = "printing";
  }

  private print() {
    const passed = (at: number) => this.clock >= at && this.before < at;
    if (passed(START)) {
      this.news.push("print");
      this.look(1);
    }
    if (passed(START + PRINT - FALL - FEED)) {
      this.paper = "feeding";
      this.strip = this.tilt = this.swing = this.speed = 0;
    }
    if (passed(START + PRINT - FALL)) this.paper = "falling";
  }

  /** The paper: pushed out bit by bit, then it falls, hops, and leans over. */
  private move(s: number) {
    if (this.paper === "none" || this.paper === "still") return;
    if (this.paper === "feeding") {
      // The printer works line by line, which can be seen.
      const fed = Math.min((this.clock - (START + PRINT - FALL - FEED)) / FEED, 1);
      this.strip = FED * (Math.floor(fed * 7) + Math.min((fed * 7 % 1) * 2.4, 1)) / 7;
      return;
    }
    this.speed += PULL * s;
    this.strip += this.speed * s;
    if (this.strip >= 1) {
      this.strip = 1;
      if (this.tilt < 0.3) this.news.push("land");
      this.speed *= -HOP;
      if (this.still || this.speed > -0.15) this.speed = 0;
    }
    const leans = this.strip > 0.9 || this.swing !== 0 ? 1 : 0;
    this.swing += ((leans - this.tilt) * 150 - this.swing * 15) * s;
    this.tilt += this.swing * s;
    if (this.still && this.strip === 1) [this.tilt, this.swing] = [1, 0];
    if (this.strip < 1 || Math.abs(this.speed) > PULL * FINE * 2 || Math.abs(1 - this.tilt) > NEAR || Math.abs(this.swing) > 0.02) return;
    this.tilt = 1;
    this.paper = "still";
    this.phase = "done";
    this.news.push("done");
  }
}
