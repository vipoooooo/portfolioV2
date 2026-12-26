import { step as spring } from "./grow";
import { HOLDS } from "./stack";
import { STRIP } from "./strip";

/** So far in front of the wall a strip is held, and the trash can stands. */
export const HELD = 1.6;
/** Half as wide as the trash can is at its mouth, and how high it is. */
export const CAN = { r: 0.86, high: 2.15 };

/** Somewhere in the plane where strips are held. */
export interface Spot {
  x: number;
  y: number;
}
/** The mouth of the trash can, once it has come up. */
export type Mouth = Spot;

/** So much of the strip hangs in the mouth before it is let go. */
const DIPS = 0.75;
/** A throw goes on for so long after the hand let go, in seconds. */
const THROW = 0.16;
const PULL = 46;
/** How far it swings behind the hand, and at most. */
const SWING = [0.011, 0.24];
/** The can waits so long after something fell in, in seconds. */
const STAYS = 0.45;
const NEAR = 0.002;

/** What a mouse does with the strips in the tray: it points at one, takes it out, and puts it back or throws it away. */
export class Carry {
  /** The one that is out of the tray. */
  slot: number | null = null;
  x = 0;
  y = 0;
  lean = 0;
  /** From its place in the tray, 0, to the hand, 1. */
  way = 0;
  /** Whether it hangs over the mouth of the can. */
  over = false;
  /** How far the can has come up, and how far its lid is open. */
  up = 0;
  lid = 0;
  /** The one that is pointed at, and how brightly each of them shines. */
  pointed: number | null = null;
  glow = Array<number>(HOLDS).fill(0);

  private mode: "hand" | "home" | "in" = "home";
  private to: Spot = { x: 0, y: 0 };
  private pace: Spot = { x: 0, y: 0 };
  private rise = { at: 0, speed: 0 };
  private fall = 0;
  private stays = 0;
  private readonly still: boolean;

  constructor(still = false) {
    this.still = still;
  }

  /** Someone holds it. */
  get held() {
    return this.slot !== null && this.mode === "hand";
  }

  take(slot: number, at: Spot) {
    this.slot = slot;
    this.mode = "hand";
    [this.x, this.y] = [at.x, at.y];
    this.to = at;
    this.pace = { x: 0, y: 0 };
    this.way = this.lean = this.fall = 0;
    this.over = false;
  }

  move(at: Spot, mouth: Mouth) {
    if (!this.held) return;
    this.to = at;
    this.over = this.meets(at, mouth);
  }

  /** `meant` is false when the hand was taken away by something else. */
  drop(mouth: Mouth, meant = true) {
    if (!this.held) return;
    const flies = { x: this.to.x + this.pace.x * THROW, y: this.to.y + this.pace.y * THROW };
    this.over = meant && (this.over || this.meets(flies, mouth));
    this.mode = this.over ? "in" : "home";
  }

  /** Straight into the can, for whoever has no mouse. */
  toss(slot: number, at: Spot) {
    this.take(slot, at);
    this.over = true;
    this.mode = "in";
  }

  get resting() {
    return this.slot === null && this.up === 0 && this.lid === 0 && this.glow.every((one, slot) => one === this.shine(slot));
  }

  /** Says which one has just gone for good. */
  step(seconds: number, mouth: Mouth): number | null {
    const toward = (from: number, to: number, pace: number) => {
      const next = this.still ? to : to + (from - to) * Math.exp(-pace * seconds);
      return Math.abs(next - to) < NEAR ? to : next;
    };
    this.glow = this.glow.map((one, slot) => toward(one, this.shine(slot), 16));
    let gone: number | null = null;
    if (this.slot !== null) gone = this.follow(seconds, mouth, toward);
    this.stays = this.slot !== null ? STAYS : Math.max(this.stays - seconds, 0);
    // It is only there while there is something to throw away.
    const wanted = (this.slot !== null && this.mode !== "home") || (this.stays > 0 && this.over) ? 1 : 0;
    this.rise = this.still ? { at: wanted, speed: 0 } : spring(this.rise, wanted, seconds);
    this.up = this.rise.at;
    this.lid = toward(this.lid, this.over && this.slot !== null ? 1 : 0, 15);
    return gone;
  }

  private follow(seconds: number, mouth: Mouth, toward: (from: number, to: number, pace: number) => number) {
    const before = { x: this.x, y: this.y };
    if (this.mode === "home") {
      this.lean = toward(this.lean, 0, 12);
      this.way = toward(this.way, 0, 11);
      if (!this.way) this.slot = null;
      return null;
    }
    this.way = toward(this.way, 1, 20);
    const above = { x: mouth.x, y: mouth.y + STRIP.length / 2 - DIPS };
    if (this.mode === "in" && Math.abs(this.x - above.x) < 0.12 && (this.fall || Math.abs(this.y - above.y) < 0.4)) {
      this.x = toward(this.x, above.x, 30);
      this.lean = toward(this.lean, 0, 20);
      this.fall += PULL * seconds;
      this.y -= this.fall * seconds;
      if (!this.still && this.y > mouth.y - STRIP.length / 2 - 0.3) return null;
      const gone = this.slot;
      this.slot = this.pointed = null;
      return gone;
    }
    const to = this.over ? above : this.to;
    const pace = this.over ? 15 : 34;
    [this.x, this.y] = [toward(this.x, to.x, pace), toward(this.y, to.y, pace)];
    const now = 1 - Math.exp(-14 * seconds);
    this.pace.x += ((this.x - before.x) / Math.max(seconds, 1e-3) - this.pace.x) * now;
    this.pace.y += ((this.y - before.y) / Math.max(seconds, 1e-3) - this.pace.y) * now;
    const lean = this.over || this.still ? 0 : Math.min(Math.max(-this.pace.x * SWING[0], -SWING[1]), SWING[1]);
    this.lean = toward(this.lean, lean, 10);
    return null;
  }

  private shine(slot: number) {
    return this.slot === null && this.pointed === slot ? 1 : 0;
  }

  /** The strip touches the can, or the hand is over it. */
  private meets({ x, y }: Spot, mouth: Mouth) {
    return Math.abs(x - mouth.x) < CAN.r + STRIP.width / 2 && y - STRIP.length / 2 < mouth.y + 0.2;
  }
}
