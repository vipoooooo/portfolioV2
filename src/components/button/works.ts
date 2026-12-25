import {
  KNOBS, partOf, RANGES, SOUNDS, stepOf,
  type Design, type KnobName, type Setting, type SoundName,
} from "./design";
import { settles, springOf } from "./spring";

/** What can be heard, or must be done, after a step. */
export type News = "press" | "release" | "tick" | "key" | "tear" | "paper" | "line";

/** How fast the button follows a finger down. */
const PUSH = { stiffness: 2600, damping: 92 };
/** Nearly at the bottom; before that, it is not let go. */
const BOTTOM = 0.93;
/** The paper is printed so long after the last change, in seconds. */
const WAIT = 0.7;
const LINES = 9;
/** Seconds for one line, and for the old paper to fly off. */
const LINE = 0.075;
const TEAR = 0.32;
/** Work is done in steps this short, so that hard springs stay calm. */
const FINE = 1 / 240;

const each = <Name extends string>(names: readonly Name[], at: (name: Name) => number) =>
  Object.fromEntries(names.map((name) => [name, at(name)])) as Record<Name, number>;

/** Everything in the machine that moves, without how it looks or sounds. */
export class Works {
  design: Design;
  /** What was touched last. */
  setting: Setting = "bounce";
  /** The button's size and corners, on their way to those of the design. */
  shape: Design;
  /** 0 is at rest, 1 all the way down; below 0 it has sprung past its place. */
  down = 0;
  /** Seconds since the button was let go, until it is at rest again. */
  since: number | null = null;
  turned: Record<KnobName, number>;
  pressed = each(SOUNDS, () => 0);
  chosen: Record<SoundName, number>;
  /** How much paper is out, and how far the old one has flown. */
  out = 1;
  gone = 0;
  /** A hand is on a knob. */
  holding = false;
  /** The key under a finger. */
  held: SoundName | null = null;

  private speed = 0;
  private pushed = false;
  /** It was let go before it was down; and whether that counts. */
  private leaving: { meant: boolean } | null = null;
  private news: News[] = [];
  private printed: string;
  private quiet = 0;
  private wanted = false;
  private paper: "still" | "leaving" | "coming" = "still";
  private clock = 0;

  constructor(design: Design) {
    this.design = design;
    this.shape = design;
    this.printed = JSON.stringify(design);
    this.turned = each(KNOBS, (name) => partOf(design, name));
    this.chosen = each(SOUNDS, (sound) => (sound === design.sound ? 1 : 0));
  }

  press() {
    this.pushed = true;
    this.leaving = null;
    this.news.push("press");
  }

  /** `meant` is false when the finger slid off, or was taken away. */
  release(meant = true) {
    if (this.pushed) this.leaving = { meant };
  }

  set(knob: KnobName, value: number) {
    const { from, to } = RANGES[knob];
    const next = { ...this.design, [knob]: Math.min(Math.max(value, from), to) };
    this.setting = knob;
    if (next[knob] === this.design[knob]) return;
    if (stepOf(next, knob) !== stepOf(this.design, knob)) this.news.push("tick");
    this.design = next;
    this.quiet = 0;
  }

  choose(sound: SoundName) {
    this.setting = "sound";
    this.news.push("key");
    if (sound === this.design.sound) return;
    this.design = { ...this.design, sound };
    this.quiet = 0;
  }

  /** The paper goes along with the code, and a new one is printed. */
  take() {
    this.wanted = true;
  }

  private get stale() {
    return this.wanted || JSON.stringify(this.design) !== this.printed;
  }

  get resting() {
    return (
      !this.pushed && this.since === null && this.down === 0 && !this.holding && !this.held &&
      this.paper === "still" && !this.stale && !this.news.length &&
      this.shape === this.design && KNOBS.every((name) => this.turned[name] === partOf(this.design, name)) &&
      SOUNDS.every((sound) => this.pressed[sound] === 0 && this.chosen[sound] % 1 === 0)
    );
  }

  /** Moves everything on, and tells what happened. */
  step(seconds: number): News[] {
    this.spring(seconds);
    this.ease(seconds);
    this.feed(seconds);
    const { news } = this;
    this.news = [];
    return news;
  }

  private spring(seconds: number) {
    for (let left = seconds; left > 0; left -= FINE) {
      const step = Math.min(left, FINE);
      if (this.pushed && this.leaving && this.down > BOTTOM) {
        if (this.leaving.meant) this.news.push("release");
        this.pushed = false;
        this.leaving = null;
        this.speed = 0;
        this.since = 0;
      }
      if (!this.pushed && this.since === null) return;
      const { stiffness, damping } = this.pushed ? PUSH : springOf(this.design.bounce);
      this.speed += (((this.pushed ? 1 : 0) - this.down) * stiffness - this.speed * damping) * step;
      this.down += this.speed * step;
      if (this.since === null) continue;
      this.since += step;
      if (this.since > settles(this.design.bounce) && Math.abs(this.down) < 0.012 && Math.abs(this.speed) < 0.2) {
        this.since = null;
        this.down = this.speed = 0;
      }
    }
  }

  private ease(seconds: number) {
    const near = 1 - Math.exp(-22 * seconds);
    const follow = (from: number, to: number, enough: number) =>
      Math.abs(to - from) < enough ? to : from + (to - from) * near;
    for (const name of KNOBS) this.turned[name] = follow(this.turned[name], partOf(this.design, name), 0.0008);
    if (this.shape !== this.design) {
      const round = follow(this.shape.round, this.design.round, 0.002);
      const size = follow(this.shape.size, this.design.size, 0.05);
      this.shape =
        round === this.design.round && size === this.design.size ? this.design : { ...this.design, round, size };
    }
    for (const sound of SOUNDS) {
      this.pressed[sound] = follow(this.pressed[sound], this.held === sound ? 1 : 0, 0.01);
      this.chosen[sound] = follow(this.chosen[sound], this.design.sound === sound ? 1 : 0, 0.01);
    }
  }

  private feed(seconds: number) {
    this.quiet += seconds;
    if (this.paper === "still") {
      if (!this.stale || (!this.wanted && (this.holding || this.quiet < WAIT))) return;
      this.paper = "leaving";
      this.clock = 0;
      this.news.push("tear");
      return;
    }
    const before = this.clock;
    this.clock += seconds;
    if (this.paper === "leaving") {
      this.gone = Math.min(this.clock / TEAR, 1);
      if (this.gone < 1) return;
      this.paper = "coming";
      this.clock = this.out = this.gone = 0;
      this.wanted = false;
      this.printed = JSON.stringify(this.design);
      this.news.push("paper");
      return;
    }
    const line = Math.floor(this.clock / LINE);
    if (line > Math.floor(before / LINE) && line < LINES) this.news.push("line");
    // Each line is a short push, and then the paper waits for the next.
    const part = Math.min((this.clock / LINE - line) / 0.62, 1);
    this.out = Math.min((line + part * (2 - part)) / LINES, 1);
    if (this.out === 1) this.paper = "still";
  }
}
