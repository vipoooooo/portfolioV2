import { ASIDE, FIRST, isOver, PARKED, partAt, swingFor, FURTHEST } from "./arm";

export type Speed = 33 | 45;
export type Event = "drop" | "lift" | "park" | "end" | "start" | "brake";

/** Full turns a second at 33⅓, and how much faster 45 is. */
const TURNS = 100 / 180;
const FAST = 45 / (100 / 3);
/** The motor needs this long to get going, and to stop, in seconds. */
const START = 0.55;
const STOP = 0.95;
/** How tightly the record follows the platter below it. */
const GRIP = 14;
/** The arm: how eagerly it turns, and how long it takes up and down. */
const TURNING = 6.5;
/** It makes way quicker than it plays. */
const HURRY = 1.7;
const UP = 0.16;
const DOWN = 0.38;
/** Turned faster than this by hand, the needle would jump. */
const MOST = 5;

type Step = { swing: number; hurry?: boolean } | { needle: "up" | "down" } | { motor: boolean };

/**
 * The player without its looks: a motor, a platter, a record that a hand can
 * hold back, and an arm. Speeds are relative: 1 is 33⅓ turns a minute.
 */
export class Machine {
  /** The record on the platter, by its place in the list. */
  record: number | null = null;
  running = false;
  speed: Speed = 33;
  /** How fast the platter and the record on it turn, and how far they have. */
  platter = { rate: 0, turn: 0 };
  disc = { rate: 0, turn: 0 };
  swing = PARKED;
  private swinging = 0;
  /** 0 is up in the air, 1 is down. */
  sunk = 1;
  /** How long the song is and where it is, in seconds. */
  length = 30;
  seconds = 0;
  hand: "arm" | "disc" | null = null;
  private wanted = PARKED;
  private plan: Step[] = [];
  private heard: Event[] = [];

  /** The needle is in the groove, so the record can be heard. */
  get playing() {
    return this.record !== null && this.sunk === 1 && this.hand !== "arm" && isOver(this.swing);
  }
  /** Someone would say that it is on. */
  get on() {
    return this.running && (this.playing || this.plan.length > 0);
  }
  /** How fast the music runs, also backwards. */
  get rate() {
    return this.playing ? this.disc.rate : 0;
  }
  get part() {
    return Math.min(this.seconds / this.length, 1);
  }
  get busy() {
    return this.plan.length > 0;
  }
  get resting() {
    return (
      !this.running && !this.hand && !this.busy &&
      !this.platter.rate && !this.disc.rate && Math.abs(this.swinging) < 1e-4
    );
  }

  /** A record comes to lie there, turned this far; it catches up at once. */
  put(record: number | null, length = 30, turn = 0) {
    this.record = record;
    this.disc = { rate: 0, turn };
    this.length = length;
    this.seconds = 0;
  }

  /** Carries on where the needle is, or starts the record. */
  play() {
    if (this.record === null) return;
    if (this.playing && this.seconds < this.length) {
      this.setMotor(true);
      return;
    }
    this.plan = [{ motor: true }, { needle: "up" }, { swing: FIRST }, { needle: "down" }];
  }
  /** Stops the platter; the needle stays where it is. */
  pause() {
    if (this.playing) {
      this.plan = [];
      this.setMotor(false);
    } else this.park();
  }
  /** The arm goes home and the motor stops. */
  park() {
    if (this.swing === PARKED && this.sunk === 1) {
      this.plan = [{ motor: false }];
      return;
    }
    this.plan = [{ needle: "up" }, { motor: false }, { swing: PARKED }, { needle: "down" }];
  }
  /** Makes way for another record. The platter keeps turning meanwhile. */
  makeWay() {
    if (this.swing <= ASIDE) {
      // From its rest there is no need to come out first.
      this.plan = this.swing === PARKED ? [] : [{ needle: "up" }];
      return;
    }
    this.plan = [{ needle: "up" }, { swing: ASIDE, hurry: true }];
  }
  /** Goes to another place in the song, as a part of it. */
  seek(part: number) {
    if (this.record === null) return;
    this.plan = [{ motor: true }, { needle: "up" }, { swing: swingFor(part) }, { needle: "down" }];
  }
  setSpeed(speed: Speed) {
    this.speed = speed;
  }

  takeArm() {
    this.plan = [];
    this.hand = "arm";
    this.wanted = this.swing;
  }
  moveArm(swing: number) {
    if (this.hand === "arm") this.wanted = Math.min(Math.max(swing, PARKED), FURTHEST);
  }
  letArmGo() {
    if (this.hand !== "arm") return;
    this.hand = null;
    // Without a record the needle would land on the bare platter.
    if (this.record !== null && isOver(this.wanted))
      this.plan = [{ motor: true }, { swing: Math.max(this.wanted, FIRST) }, { needle: "down" }];
    else this.plan = [{ motor: false }, { swing: PARKED }, { needle: "down" }];
  }

  takeDisc() {
    if (this.record === null) return;
    this.hand = "disc";
    this.disc.rate = 0;
  }
  /** The hand turned the record this far, in radians, in so many seconds. */
  turnDisc(angle: number, seconds: number) {
    if (this.hand !== "disc") return;
    const rate = angle / (2 * Math.PI * TURNS * Math.max(seconds, 1e-3));
    this.disc.rate = Math.min(Math.max(rate, -MOST), MOST);
  }
  letDiscGo() {
    if (this.hand === "disc") this.hand = null;
  }

  private setMotor(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    this.heard.push(on ? "start" : "brake");
  }

  /** Does the next thing of the plan; true once that is done. */
  private follow(step: Step, seconds: number) {
    if ("motor" in step) {
      this.setMotor(step.motor);
      return true;
    }
    if ("swing" in step) {
      this.wanted = step.swing;
      this.turnArm(seconds, step.hurry ? HURRY : 1);
      if (Math.abs(this.swing - step.swing) > 0.002 || Math.abs(this.swinging) > 0.02) return false;
      this.swing = step.swing;
      this.swinging = 0;
      return true;
    }
    if (step.needle === "up") {
      if (this.sunk === 1 && isOver(this.swing)) this.heard.push("lift");
      this.sunk = Math.max(this.sunk - seconds / UP, 0);
      return this.sunk === 0;
    }
    this.sunk = Math.min(this.sunk + seconds / DOWN, 1);
    if (this.sunk < 1) return false;
    if (this.record !== null && isOver(this.swing)) {
      this.seconds = Math.min(Math.max(partAt(this.swing), 0), 1) * this.length;
      this.heard.push("drop");
    } else this.heard.push("park");
    return true;
  }
  /** A calm move without overshoot. */
  private turnArm(seconds: number, hurry = 1) {
    const pull = TURNING * (this.hand === "arm" ? 3 : hurry);
    const away = this.swing - this.wanted;
    const fall = Math.exp(-pull * seconds);
    const push = (this.swinging + pull * away) * seconds;
    this.swinging = (this.swinging - pull * push) * fall;
    this.swing = this.wanted + (away + push) * fall;
  }

  /** What happens in so many seconds. */
  step(seconds: number): Event[] {
    this.heard = [];
    while (this.plan.length && this.follow(this.plan[0], seconds)) this.plan.shift();
    if (this.hand === "arm") {
      if (this.sunk === 1 && isOver(this.swing) && this.record !== null) this.heard.push("lift");
      this.sunk = Math.max(this.sunk - seconds / UP, 0);
      this.turnArm(seconds);
    }

    const aim = this.running ? (this.speed === 45 ? FAST : 1) : 0;
    const { platter, disc } = this;
    const change = seconds / (platter.rate < aim ? START : STOP);
    platter.rate = platter.rate < aim
      ? Math.min(platter.rate + change, aim)
      : Math.max(platter.rate - change, aim);
    if (this.hand !== "disc") {
      disc.rate += (platter.rate - disc.rate) * (1 - Math.exp(-GRIP * seconds));
      if (Math.abs(disc.rate - platter.rate) < 0.002) disc.rate = platter.rate;
    }
    for (const thing of [platter, disc])
      thing.turn = (thing.turn + thing.rate * TURNS * 2 * Math.PI * seconds) % (2 * Math.PI);

    if (this.playing && !this.busy) {
      this.seconds = Math.min(Math.max(this.seconds + disc.rate * seconds, 0), this.length);
      this.swing = swingFor(this.part);
      if (this.seconds === this.length && this.hand !== "disc") {
        this.heard.push("end");
        this.park();
      }
    }
    return this.heard;
  }

  /** The sound knows best where it is. */
  hearAt(seconds: number) {
    if (!this.playing || this.busy) return;
    const off = seconds - this.seconds;
    this.seconds = Math.abs(off) > 0.5 ? seconds : this.seconds + off * 0.1;
  }

  /** For people who do not want motion: straight to how it ends up. */
  finish() {
    const heard: Event[] = [];
    for (let i = 0; i < 600 && this.busy; i++) heard.push(...this.step(1 / 60));
    return heard;
  }
}
