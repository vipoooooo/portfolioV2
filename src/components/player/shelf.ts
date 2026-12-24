import { CubicBezierCurve3, Quaternion, Vector3, type Ray } from "three";
import deck from "./deck.json";
import type { Layout } from "./view";

export const SLEEVE = { size: 3.15, thick: 0.05 };
export const THICK = 0.02;
/** How far the sleeves lean back, and how far apart they stand. */
const LEAN = 0.3;
/** Further apart when there are few, so that a finger can pick one. */
const gapFor = (count: number) => Math.min(0.42, 1.7 / count);
/**
 * How high a sleeve comes up when it is pointed at, played or emptied. The
 * one that plays stands out only a little, or it would hide those behind it.
 */
export const RISE = { asked: 0.95, playing: 0.13, open: 1.2 };
/** How far a record flies in a second, whatever way it takes. */
const PACE = 11;
/** The part of the way after which it has left the sleeve. */
const OUT = 0.42;
/**
 * Which way round they pass each other, so that they never touch, and where
 * the next one waits in the air while the platter is taken. The old one sets
 * off when the next one has come as far as the cue. Found by trying
 * very many; `swap.test.ts` keeps watch.
 */
const BOW = {
  beside: { cue: 0.44, wait: 0.62, coming: new Vector3(0.06, -0.01, -1.69), going: new Vector3(0.02, -0.39, 2.22) },
  behind: { cue: 0.3, wait: 0.51, coming: new Vector3(0, 0.07, 0.48), going: new Vector3(0, -0.21, -0.73) },
};
/** Further than this, a record is in the way of the platter. */
const NEAR = 0.84;
/** How fast one picks up speed, or turns back halfway. */
const PUSH = 13;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const part = (t: number, from: number, to: number) => Math.min(Math.max((t - from) / (to - from), 0), 1);
const RIGHT = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
/** How a record stands in its sleeve. */
const INSIDE = new Quaternion().setFromAxisAngle(RIGHT, Math.PI / 2);
/** How far along it is when it looks out as far as in the row, by `PEEK`. */
const PEEKING = 0.162;
const FLAT = new Quaternion();
/** In a hand it is tipped a little towards the viewer. */
const TIPPED = new Quaternion().setFromAxisAngle(RIGHT, 0.35);

export interface Pose {
  position: Vector3;
  quaternion: Quaternion;
}

interface Flight {
  /** 0 is in the sleeve, 1 is on the platter. */
  at: number;
  to: 0 | 1;
  /** Where a hand holds it, and how much of it is still the hand's doing. */
  held: Vector3 | null;
  grip: number;
  speed: number;
  /** Round the back, 1, or round the front, -1, so that two can pass. */
  bow: number;
  /** How far it has turned, and how fast it still does, in radians. */
  turn: number;
  spin: number;
  /** It left its sleeve sideways, in the row. */
  aside: boolean;
}

export interface News {
  /** Records that began to slide out, landed, left the platter or got home. */
  slid: number[];
  landed: number[];
  left: number[];
  home: number[];
}

/** Where all the sleeves and records are, and how they get there. */
export class Shelf {
  readonly rises: number[];
  readonly flights: Flight[];
  /** The one that is pointed at. */
  asked: number | null = null;
  /** The record that is on the platter, or belongs there next. */
  chosen: number | null = null;
  /** Where a sleeve is that is not in the crate, but on its way there. */
  carry: (i: number, home: Pose) => Pose = (_, home) => home;
  private readonly count: number;
  private readonly layout: Layout;

  constructor(count: number, layout: Layout) {
    this.count = count;
    this.layout = layout;
    this.rises = Array.from({ length: count }, () => 0);
    this.flights = this.rises.map(() => ({ at: 0, to: 0, held: null, grip: 0, speed: 0, bow: 1, turn: 0, spin: 0, aside: false }));
  }

  /** The same records in another arrangement. */
  moveTo(layout: Layout) {
    const next = new Shelf(this.count, layout);
    next.rises.splice(0, this.count, ...this.rises);
    this.flights.forEach((flight, i) => (next.flights[i] = flight));
    next.asked = this.asked;
    next.chosen = this.chosen;
    next.carry = this.carry;
    return next;
  }

  get moving() {
    return this.flights.some(({ at, to, grip }) => at !== to || grip > 0) ||
      this.rises.some((rise, i) => Math.abs(rise - this.riseOf(i)) > 0.002);
  }

  private get bows() {
    return this.layout.beside ? BOW.beside : BOW.behind;
  }
  private riseOf(i: number) {
    const { at, to, held } = this.flights[i];
    if (held || (at > 0 && at < 1) || at !== to) return RISE.open;
    if (at === 1) return RISE.playing;
    return this.asked === i ? RISE.asked : 0;
  }

  sleeve(i: number, rise = this.rises[i]): Pose {
    const [x, z] = this.layout.crate;
    const position = new Vector3(x + ((i * 7) % 5 - 2) * 0.012, 0.11, z + 0.84 - i * gapFor(this.count));
    position.addScaledVector(new Vector3(0, Math.cos(LEAN), -Math.sin(LEAN)), rise);
    return { position, quaternion: new Quaternion().setFromAxisAngle(RIGHT, -LEAN) };
  }
  sleeveNow(i: number) {
    return this.carry(i, this.sleeve(i));
  }
  /**
   * The sleeve that a ray hits. It counts where they stand at rest, so that
   * one that comes up does not cover the others behind it.
   */
  pick(ray: Ray): number | null {
    const hits = (i: number, rise: number) => {
      const { position, quaternion } = this.sleeve(i, rise);
      const back = quaternion.clone().invert();
      const from = ray.origin.clone().sub(position).applyQuaternion(back);
      const along = ray.direction.clone().applyQuaternion(back);
      const t = -from.z / along.z;
      const [x, y] = [from.x + along.x * t, from.y + along.y * t];
      return t > 0 && Math.abs(x) < SLEEVE.size / 2 && y > 0 && y < SLEEVE.size;
    };
    for (let i = 0; i < this.count; i++)
      if (hits(i, this.flights[i].at === 1 ? RISE.playing : 0)) return i;
    if (this.asked !== null && hits(this.asked, this.rises[this.asked])) return this.asked;
    return null;
  }
  /** Lying on the platter. */
  get spindle() {
    const [x, z] = this.layout.deck;
    return new Vector3(x + deck.spindle[0], deck.discTop - THICK, z - deck.spindle[1]);
  }

  private path(i: number, at: number, bow = this.flights[i].bow): Pose {
    const sleeve = this.sleeveNow(i);
    const standing = sleeve.quaternion.clone().multiply(INSIDE);
    const right = RIGHT.clone().applyQuaternion(sleeve.quaternion);
    const up = UP.clone().applyQuaternion(sleeve.quaternion);
    const inside = sleeve.position.addScaledVector(up, SLEEVE.size / 2);
    const { beside } = this.layout;
    const sideways = beside || this.flights[i].aside;
    const free = inside.clone().addScaledVector(sideways ? right : up, sideways ? 3.3 : 3.1);
    if (at <= OUT)
      return {
        position: inside.lerp(free, ease(part(at, 0, OUT)) * 0.5 + part(at, 0, OUT) ** 2 * 0.5),
        quaternion: standing,
      };
    const land = this.spindle;
    const curve = beside
      ? new CubicBezierCurve3(free, free.clone().add(new Vector3(1.5, 0.35, 0.2)), land.clone().add(new Vector3(0, 1.5, 0)), land)
      : new CubicBezierCurve3(free, free.clone().add(new Vector3(0, 0.8, 1.6)), land.clone().add(new Vector3(0, 2, 0)), land);
    const t = part(at, OUT, 1);
    // It sets off with the speed it slides out with, and lands softly.
    const along = 1 - (1 - t) ** 1.9;
    const position = curve.getPoint(along);
    const aside = Math.sin(Math.PI * along) ** 2;
    const { coming, going } = this.bows;
    position.addScaledVector(coming, (aside * (1 + bow)) / 2);
    position.addScaledVector(going, (aside * (1 - bow)) / 2);
    return {
      position,
      quaternion: standing.slerp(FLAT, ease(part(t, 0.02, 0.86))),
    };
  }

  disc(i: number): Pose {
    const { at, held, grip } = this.flights[i];
    const pose = this.path(i, at);
    if (!grip || !held) return pose;
    const strong = grip * grip * (3 - 2 * grip);
    pose.position.lerp(held, strong);
    pose.quaternion.slerp(TIPPED, strong);
    return pose;
  }

  /** How much of the way it does in a second, at the same pace everywhere. */
  private rate(i: number) {
    const { at } = this.flights[i];
    const [from, to] = [Math.max(at - 0.015, 0), Math.min(at + 0.015, 1)];
    const long = this.path(i, from).position.distanceTo(this.path(i, to).position) / (to - from);
    // Only the last bit onto the spindle takes care.
    const care = 0.3 + 0.7 * part(1 - at, 0, 0.3);
    return Math.min(Math.max((PACE * care) / Math.max(long, 0.01), 0.55), 2.6);
  }

  /** Brings a record to the platter; whatever lies there makes room meanwhile. */
  choose(i: number | null) {
    this.chosen = i;
    this.launched = null;
  }
  /** The same, straight out of the row, where it looks out by a part. */
  launch(i: number, peek: number) {
    this.choose(i);
    const flight = this.flights[i];
    if (flight.at) return;
    this.launched = i;
    this.rises[i] = RISE.open;
    Object.assign(flight, { at: Math.max(PEEKING * peek, 0.01), aside: true, bow: 1 });
  }
  /** It comes from the front, so the old one leaves round the back. */
  private launched: number | null = null;
  hold(i: number, at: Vector3) {
    const flight = this.flights[i];
    flight.held = flight.held?.copy(at) ?? at.clone();
    this.holding = i;
  }
  holding: number | null = null;
  /** Lets go: it lands if it is over the player, or goes home. */
  drop(over: boolean) {
    const i = this.holding;
    this.holding = null;
    if (i === null) return;
    const flight = this.flights[i];
    const free = this.flights.every(({ at }, other) => other === i || at < NEAR);
    flight.at = over ? (free ? 0.86 : this.bows.wait) : OUT;
    flight.speed = 0;
    this.chosen = over ? i : this.chosen === i ? null : this.chosen;
  }

  /**
   * `clear` means that the arm is out of the way, and `ready` that a sleeve
   * stands in the crate.
   */
  step(seconds: number, clear: boolean, ready: (i: number) => boolean = () => true): News {
    const news: News = { slid: [], landed: [], left: [], home: [] };
    this.flights.forEach((flight, i) => {
      const held = this.holding === i;
      flight.grip = held
        ? Math.min(flight.grip + seconds / 0.16, 1)
        : Math.max(flight.grip - seconds / 0.28, 0);
      if (!flight.grip && !held) flight.held = null;
      if (held) {
        if (!flight.at) news.slid.push(i);
        flight.at = Math.max(flight.at, 0.02);
        return;
      }
      flight.to = this.chosen === i ? 1 : 0;
      if (flight.at === 1) {
        flight.turn = flight.spin = 0;
      } else {
        flight.turn += flight.spin * seconds;
        flight.spin *= Math.exp(-2.5 * seconds);
      }
      if (flight.at === flight.to) {
        flight.speed = 0;
        return;
      }
      if (flight.at === 1) {
        // It sets off on its cue, so that the two always meet the same way.
        const next = this.chosen === null ? null : this.flights[this.chosen];
        if (!clear || (next && next.at < this.bows.cue)) return;
        news.left.push(i);
      }
      // First the sleeve comes up, clear of the side of the crate.
      const lifted = this.rises[i] > RISE.open - 0.22 && ready(i);
      const inside = flight.at < OUT;
      if (!lifted && (inside || (!flight.to && flight.at - seconds * 2.6 < OUT))) return;
      if (!flight.at) news.slid.push(i);
      const before = flight.at;
      const way = flight.to ? 1 : -1;
      // At either end of the bow nobody can see which way round it goes.
      const round = this.launched === null ? way : -way;
      if (before <= OUT || before === 1) flight.bow = round;
      else flight.bow += (round - flight.bow) * (1 - Math.exp(-9 * seconds));
      const blocked = flight.to === 1 &&
        this.flights.some(({ at }, other) => other !== i && at > NEAR);
      // It slows down towards the place where it waits, and does not stop dead.
      const room = blocked ? Math.min(Math.max((this.bows.wait - before) / 0.1, 0), 1) : 1;
      flight.speed += (way * room - flight.speed) * (1 - Math.exp(-PUSH * seconds));
      flight.at = Math.min(Math.max(before + flight.speed * this.rate(i) * seconds, 0), 1);
      if (!flight.to && before > OUT && flight.at <= OUT) news.slid.push(i);
      if (flight.at === 1 && before < 1) {
        flight.aside = false;
        news.landed.push(i);
      }
      if (!flight.at && before) {
        flight.turn = flight.spin = 0;
        flight.aside = false;
        news.home.push(i);
      }
    });
    for (let i = 0; i < this.count; i++) {
      const to = this.riseOf(i);
      this.rises[i] += (to - this.rises[i]) * (1 - Math.exp(-18 * seconds));
      if (Math.abs(this.rises[i] - to) < 0.002) this.rises[i] = to;
    }
    return news;
  }
}
