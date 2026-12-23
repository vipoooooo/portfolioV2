import type RAPIER from "@dimforge/rapier3d-compat";
import type { Collider, RigidBody, World } from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 } from "three";
import { Cracks, type Blueprint } from "./cracks";
import { pull, read, steer, toBody, toRoom, turnOf } from "./hand";
import { aimBlow, poseAt, LIFT, poised, SWING_END, type BlowPlan } from "./swing";

type Engine = typeof RAPIER;

/** Pieces that hold together. They all move with the statue they came from. */
export interface Lump {
  body: RigidBody;
  pieces: number[];
}

/** Something was hit hard enough to notice. */
export interface Blow {
  point: Vector3;
  /** Points away from the surface that was hit. */
  normal: Vector3;
  /** From 0 to 1. */
  strength: number;
}

export interface Walls {
  /** From the middle to each side, level with the statue, in metres. */
  left: number;
  right: number;
  /** How much closer they get for every metre towards the viewer. */
  spread: number;
}

/** Metres, kilograms, seconds and joules throughout. */
const GRAVITY = 9.81;
const STEP = 1 / 120;
/** While something is being struck. */
const FINE_STEP = 1 / 240;
const PLASTER = 1600;
/** The foot has a heavy core, as top-heavy busts do, to keep it standing. */
const FOOT = 5200;
const HEAD = { half: [0.06, 0.021, 0.021], mass: 1.45 } as const;
const HANDLE = { half: [0.014, 0.158, 0.0105], y: -0.146, mass: 0.2 } as const;
export const ROOM = { back: -0.8, front: 0.42, height: 3 };

/** Which things meet: pieces 1, floor 2, hammer's head 4, its handle 8, walls 16. */
const PIECE = (0x1 << 16) | 0x17;
const FLOOR = (0x2 << 16) | 0xf;
const WALL = (0x10 << 16) | 0xf;
const HAMMER = (0x4 << 16) | 0x13;
/** The handle would only get in the way of a swing. */
const WOOD = (0x8 << 16) | 0x12;
/**
 * A swing can reach out past the walls, which nobody can see. When it is only
 * carried, the hand keeps the hammer clear of the statue as well.
 */
const MEETS = { loose: 0xffffffff, swinging: 0xffffffef, carried: 0xffffffee };

/** Slower than this is a touch, not a blow. */
const BLOW_FROM = 0.7;
/** Putting something down is slower than this. */
const BREAK_FROM = 1.3;
/** How much of a blow goes into cracks: steel bites, a fall is spread out. */
const BITE = { hammer: 0.9, fall: 0.35 };
/** A blow of this many joules looks as hard as it gets. */
const HARDEST = 55;
const FAINTEST = 0.09;

/** What an arm can do to a hammer: metres per second, and radians, gained per second. */
const ARM = { push: 170, twist: 1500 };
const SLACK = 0.1;
const MEND = 0.85;
/** Where the hammer is put down. */
const PARK = new Vector3(0.36, 0.066, 0.2);
/** It stands on its head there, as such hammers do. */
const PARKED = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
const DROP_SPEED = 2.2;

type Hand =
  | { doing: "nothing" }
  | { doing: "holding"; body: RigidBody; held: Vector3; target: Vector3 }
  | { doing: "swinging"; plan: BlowPlan; time: number; met: boolean }
  | { doing: "parking"; time: number }
  | { doing: "hovering" };

interface Pose {
  position: Vector3;
  turn: Quaternion;
}

export class Room {
  lumps: Lump[] = [];
  readonly hammer: RigidBody;
  private readonly engine: Engine;
  private readonly world: World;
  private readonly events: RAPIER.EventQueue;
  private readonly blueprint: Blueprint;
  private readonly cracks: Cracks;
  private readonly random: () => number;
  private readonly everything: number[];
  private readonly lumpAt = new Map<number, Lump>();
  private readonly lumpOf: Lump[] = [];
  private walls: Collider[] = [];
  private right = 1;
  private hand: Hand = { doing: "nothing" };
  private hover: Vector3 | null = null;
  /** A blow that was asked for during a swing. */
  private next: BlowPlan | null = null;
  private held: keyof typeof MEETS = "loose";
  private mends: { from: Pose[]; time: number } | null = null;
  /** It survives its own way in, unless someone gets to it first. */
  private sturdy = false;
  private lastHead = new Vector3();
  private spare = 0;
  private calm = 0;

  constructor(engine: Engine, blueprint: Blueprint, random = Math.random) {
    this.engine = engine;
    this.blueprint = blueprint;
    this.random = random;
    this.world = new engine.World({ x: 0, y: -GRAVITY, z: 0 });
    this.world.numSolverIterations = 6;
    this.events = new engine.EventQueue(true);
    this.cracks = new Cracks(blueprint.pieces.length, blueprint.bonds);
    this.everything = blueprint.pieces.map((_, i) => i);
    this.addPlace([5, 0.5, 5], [0, -0.5, 0], 0, FLOOR);
    this.addPlace([5, ROOM.height, 0.5], [0, ROOM.height, ROOM.back - 0.5]);
    this.addPlace([5, ROOM.height, 0.5], [0, ROOM.height, ROOM.front + 0.5]);
    this.hammer = this.makeHammer();
    this.stand();
  }

  free() {
    this.events.free();
    this.world.free();
  }

  private addPlace(half: number[], at: number[], turn = 0, groups = WALL) {
    const [x, y, z] = half;
    const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn);
    return this.world.createCollider(
      this.engine.ColliderDesc.cuboid(x, y, z)
        .setTranslation(at[0], at[1], at[2])
        .setRotation(spin)
        .setFriction(0.7)
        .setRestitution(0.1)
        .setCollisionGroups(groups)
    );
  }

  setWalls({ left, right, spread }: Walls) {
    for (const wall of this.walls) this.world.removeCollider(wall, true);
    this.right = right;
    const lean = Math.atan(spread);
    const thick = 0.5;
    const wall = (side: number, half: number) =>
      this.addPlace(
        [thick, ROOM.height, 5],
        [side * (half + thick * Math.cos(lean)), ROOM.height, thick * Math.sin(lean)],
        -side * lean
      );
    this.walls = [wall(-1, left), wall(1, right)];
    // Whatever a narrower room leaves outside comes back in.
    for (const { body } of [...this.lumps, { body: this.hammer }]) {
      const at = body.translation();
      const { x } = body.worldCom();
      const inside = Math.min(Math.max(x, 0.1 - left), right - 0.1);
      if (x !== inside) body.setTranslation({ ...at, x: at.x + inside - x }, true);
    }
    this.wake();
  }

  private makeHammer() {
    const { RigidBodyDesc, ColliderDesc, ActiveEvents } = this.engine;
    const { x, y, z } = PARK;
    const body = this.world.createRigidBody(
      RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setRotation(PARKED)
        .setCcdEnabled(true)
        .setAngularDamping(0.6)
    );
    const [hx, hy, hz] = HEAD.half;
    this.world.createCollider(
      ColliderDesc.cuboid(hx, hy, hz)
        .setMass(HEAD.mass)
        .setFriction(0.45)
        .setRestitution(0.05)
        .setCollisionGroups(HAMMER)
        .setActiveEvents(ActiveEvents.CONTACT_FORCE_EVENTS)
        .setContactForceEventThreshold(30),
      body
    );
    const [wx, wy, wz] = HANDLE.half;
    this.world.createCollider(
      ColliderDesc.cuboid(wx, wy, wz)
        .setTranslation(0, HANDLE.y, 0)
        .setMass(HANDLE.mass)
        .setFriction(0.6)
        .setCollisionGroups(WOOD),
      body
    );
    return body;
  }

  private addLump(pieces: number[], { position, turn }: Pose): Lump {
    const { RigidBodyDesc, ColliderDesc, ActiveEvents } = this.engine;
    const body = this.world.createRigidBody(
      RigidBodyDesc.dynamic()
        .setTranslation(position.x, position.y, position.z)
        .setRotation(turn)
        // It lands fast enough to sink into the floor between two steps.
        .setCcdEnabled(true)
        .setLinearDamping(0.05)
        .setAngularDamping(0.35)
    );
    const lump = { body, pieces };
    for (const piece of pieces) {
      const { v, h } = this.blueprint.pieces[piece];
      const shape = ColliderDesc.convexHull(new Float32Array(h));
      if (!shape) continue;
      const standing = h.some((value, i) => i % 3 === 1 && value === 0);
      const collider = this.world.createCollider(
        shape
          .setMass(v * (standing ? FOOT : PLASTER))
          .setFriction(0.62)
          .setRestitution(0.08)
          .setCollisionGroups(PIECE)
          .setActiveEvents(ActiveEvents.CONTACT_FORCE_EVENTS)
          .setContactForceEventThreshold(30),
        body
      );
      this.lumpAt.set(collider.handle, lump);
      this.lumpOf[piece] = lump;
    }
    this.lumps.push(lump);
    return lump;
  }

  private removeLump(lump: Lump) {
    for (let i = 0; i < lump.body.numColliders(); i++)
      this.lumpAt.delete(lump.body.collider(i).handle);
    if (this.hand.doing === "holding" && this.hand.body === lump.body)
      this.hand = { doing: "nothing" };
    this.world.removeRigidBody(lump.body);
    this.lumps = this.lumps.filter((other) => other !== lump);
  }

  /** The whole statue, standing in the middle. */
  stand() {
    this.mends = null;
    this.next = null;
    this.sturdy = false;
    for (const lump of [...this.lumps]) this.removeLump(lump);
    this.cracks.mend();
    this.addLump(this.everything, { position: new Vector3(), turn: new Quaternion() });
    this.wake();
  }

  /** The whole statue, on its way down from this far above the floor. */
  drop(height: number) {
    this.stand();
    this.sturdy = true;
    const { body } = this.lumps[0];
    body.setTranslation({ x: 0, y: height, z: 0 }, true);
    body.setLinvel({ x: 0, y: -DROP_SPEED, z: 0 }, true);
  }

  /** Every piece goes back to where it belongs. */
  mend() {
    if (this.mends) return;
    const from = this.everything.map((piece) => this.poseOf(piece));
    for (const lump of [...this.lumps]) this.removeLump(lump);
    this.next = null;
    this.hand = { doing: "parking", time: 0 };
    this.mends = { from, time: 0 };
    this.wake();
  }

  get mending() {
    return this.mends !== null;
  }

  /** Nothing moves, and nothing will until something is touched. */
  get resting() {
    const idle = this.hand.doing === "nothing" || this.hand.doing === "hovering";
    return this.calm > 0.4 && idle && !this.mends;
  }

  get holding() {
    return this.hand.doing === "holding";
  }

  wake() {
    this.calm = 0;
  }

  /** Where a piece is. Every piece shares the statue's own origin. */
  poseOf(piece: number): Pose {
    if (this.mends) {
      const { from, time } = this.mends;
      // The lowest pieces go first, so that it is built from the ground up.
      const height = (this.blueprint.pieces[piece].h[1] ?? 0) / 0.6;
      const t = Math.min(Math.max((time / MEND - height * 0.3) / 0.7, 0), 1);
      const eased = t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4;
      return {
        position: from[piece].position.clone().multiplyScalar(1 - eased),
        turn: from[piece].turn.clone().slerp(new Quaternion(), eased),
      };
    }
    const { body } = this.lumpOf[piece];
    return { position: read(body.translation()), turn: turnOf(body) };
  }

  /**
   * Writes every piece's turn, place and wear as eight numbers each, ready for
   * drawing.
   */
  writePoses(into: Float32Array) {
    const write = (piece: number, { position, turn }: Pose, wear: number) => {
      turn.toArray(into, piece * 8);
      position.toArray(into, piece * 8 + 4);
      into[piece * 8 + 7] = wear;
    };
    if (this.mends) {
      for (const piece of this.everything) write(piece, this.poseOf(piece), 0);
      return;
    }
    for (const { body, pieces } of this.lumps) {
      const pose = { position: read(body.translation()), turn: turnOf(body) };
      for (const piece of pieces) write(piece, pose, this.cracks.wear(piece));
    }
  }

  /** What a ray from the eye meets first: a piece, or if wanted the hammer. */
  look(from: Vector3, direction: Vector3, hammerToo = false) {
    const ray = new this.engine.Ray(from, direction);
    const hit = this.world.castRayAndGetNormal(
      ray, 20, true, undefined, (0x2 << 16) | (hammerToo ? 0xd : 0x1)
    );
    const body = hit?.collider.parent();
    if (!hit || !body) return null;
    return {
      body,
      point: from.clone().addScaledVector(direction, hit.timeOfImpact),
      normal: read(hit.normal),
    };
  }

  /** Something worth hitting, for people who do not point at it. */
  nextTarget() {
    const [lump] = [...this.lumps].sort((a, b) => b.pieces.length - a.pieces.length);
    const eye = new Vector3(0, 0.7, 2.4);
    for (let i = 0; lump && i < 12; i++) {
      const piece = lump.pieces[Math.floor(this.random() * lump.pieces.length)];
      const middle = new Vector3();
      const { h } = this.blueprint.pieces[piece];
      for (let c = 0; c < h.length; c += 3)
        middle.add(new Vector3(h[c], h[c + 1], h[c + 2]));
      const at = toRoom(lump.body, middle.divideScalar(h.length / 3));
      const seen = this.look(eye, at.sub(eye).normalize());
      if (seen) return seen;
    }
    return {
      lump,
      point: lump ? read(lump.body.worldCom()) : new Vector3(0, 0.3, 0),
      normal: new Vector3(0, 0, 1),
    };
  }

  /** Swings the hammer at a point, after the swing that is under way. */
  strike(point: Vector3, normal: Vector3, look: Vector3) {
    if (this.mends) return;
    const plan = aimBlow(point, normal, look);
    if (this.hand.doing === "swinging") this.next = plan;
    else this.swing(plan);
  }

  private swing(plan: BlowPlan) {
    this.next = null;
    this.hand = { doing: "swinging", plan, time: 0, met: false };
    this.wake();
  }

  /** Holds the hammer ready at a point, or puts it down. */
  poise(point: Vector3 | null) {
    this.hover = point?.clone() ?? null;
    if (this.hand.doing === "swinging" || this.hand.doing === "holding") return;
    if (point) this.hand = { doing: "hovering" };
    else if (this.hand.doing === "hovering") this.hand = { doing: "parking", time: 0 };
    this.wake();
  }

  grab(body: RigidBody, point: Vector3) {
    if (body !== this.hammer) this.sturdy = false;
    this.hand = { doing: "holding", body, held: toBody(body, point), target: point.clone() };
    this.wake();
  }

  haul(target: Vector3) {
    if (this.hand.doing === "holding") this.hand.target.copy(target);
    this.wake();
  }

  letGo() {
    this.hand = { doing: "nothing" };
    this.hover = null;
    this.wake();
  }

  /** Moves on by some real time, in small even steps. */
  advance(seconds: number): Blow[] {
    const blows: Blow[] = [];
    this.spare = Math.min(this.spare + seconds, 0.05);
    for (;;) {
      const step = this.hand.doing === "swinging" ? FINE_STEP : STEP;
      if (this.spare < step || this.resting) break;
      this.spare -= step;
      blows.push(...this.step(step));
    }
    if (this.resting) this.spare = 0;
    return blows;
  }

  /** The hand moves the hammer towards a pose, as far as its strength goes. */
  private carry(
    { position, turn }: Pose,
    { velocity, spin }: { velocity: Vector3; spin: Vector3 },
    seconds: number,
    { firm, strength }: { firm: number; strength: number }
  ) {
    const now = turnOf(this.hammer);
    const change = turn.clone().multiply(now.invert());
    if (change.w < 0) change.set(-change.x, -change.y, -change.z, -change.w);
    const angle = 2 * Math.acos(Math.min(change.w, 1));
    const axis = new Vector3(change.x, change.y, change.z);
    const twist = axis.lengthSq() > 1e-12 ? axis.setLength(angle * firm) : axis;
    const wantedSpin = spin.clone().add(twist);
    const head = read(this.hammer.translation());
    const arm = read(this.hammer.worldCom()).sub(head);
    const wanted = velocity
      .clone()
      .addScaledVector(position.clone().sub(head), firm)
      .add(new Vector3().crossVectors(wantedSpin, arm));
    // The hand also carries its weight.
    wanted.y += GRAVITY * seconds;
    steer(this.hammer, wanted, wantedSpin, {
      push: ARM.push * strength * seconds,
      twist: ARM.twist * strength * seconds,
    });
  }

  private useHand(seconds: number) {
    const { hand } = this;
    const held =
      hand.doing === "nothing" || hand.doing === "holding"
        ? "loose"
        : hand.doing === "swinging" &&
            hand.time > LIFT &&
            hand.time < SWING_END + SLACK
          ? "swinging"
          : "carried";
    if (held !== this.held) {
      this.held = held;
      this.hammer.collider(0).setCollisionGroups((HAMMER & MEETS[held]) >>> 0);
      this.hammer.collider(1).setCollisionGroups((WOOD & MEETS[held]) >>> 0);
    }
    const still = { velocity: new Vector3(), spin: new Vector3() };
    if (hand.doing === "holding") {
      pull(hand.body, hand.held, hand.target, seconds);
      hand.body.setAngvel(read(hand.body.angvel()).multiplyScalar(1 - 3 * seconds), true);
    } else if (hand.doing === "swinging") {
      hand.time += seconds;
      if (hand.time < SWING_END) {
        const pose = poseAt(hand.plan, hand.time);
        // Once it has struck, its own weight does the work, not the arm.
        this.carry(pose, pose, seconds, { firm: 90, strength: hand.met ? 0.04 : 1 });
      } else if (hand.time > SWING_END + SLACK) {
        // The arm gives way after a blow, then takes the hammer back.
        if (this.next) this.swing(this.next);
        else this.hand = this.hover ? { doing: "hovering" } : { doing: "parking", time: 0 };
      }
    } else if (hand.doing === "hovering" && this.hover) {
      this.carry(poised(this.hover), still, seconds, { firm: 16, strength: 0.35 });
    } else if (hand.doing === "parking") {
      hand.time += seconds;
      const spot = PARK.clone();
      spot.x = Math.min(spot.x, this.right - 0.14);
      if (hand.time < 0.3) spot.y = 0.25;
      const pose = { position: spot, turn: PARKED };
      this.carry(pose, still, seconds, { firm: 14, strength: 0.35 });
      if (hand.time > 0.75) this.hand = { doing: "nothing" };
    }
  }

  private step(seconds: number): Blow[] {
    this.useHand(seconds);
    const { world, hammer } = this;
    const bodies = [hammer, ...this.lumps.map(({ body }) => body)];
    const before = new Map(
      bodies.map((body) => [
        body.handle,
        {
          velocity: read(body.linvel()),
          spin: read(body.angvel()),
          middle: read(body.worldCom()),
        },
      ])
    );
    world.timestep = seconds;
    world.step(this.events);
    this.moveMends(seconds);

    /** How fast a point of something moved just before the step. */
    const speedAt = (collider: Collider, point: Vector3) => {
      const was = before.get(collider.parent()?.handle ?? -1);
      if (!was) return new Vector3();
      return new Vector3()
        .crossVectors(was.spin, point.clone().sub(was.middle))
        .add(was.velocity);
    };

    const blows: Blow[] = [];
    const hurt = new Map<Lump, { point: Vector3; energy: number; steel: boolean }[]>();
    this.events.drainContactForceEvents((event) => {
      const one = world.getCollider(event.collider1());
      const two = world.getCollider(event.collider2());
      const impulse = event.totalForceMagnitude() * seconds;
      const lumps = [one, two].map((c) => this.lumpAt.get(c.handle));
      const steel = [one, two].some((c) => c.parent()?.handle === hammer.handle);
      let point: Vector3 | null = null;
      let normal = new Vector3(0, 1, 0);
      world.contactPair(one, two, (manifold) => {
        if (!manifold.numSolverContacts()) return;
        point = read(manifold.solverContactPoint(0));
        normal = read(manifold.normal());
      });
      if (!point) return;
      const meeting = speedAt(one, point).sub(speedAt(two, point));
      const speed = Math.abs(meeting.dot(normal));
      if (speed < BLOW_FROM) return;
      if (steel && this.hand.doing === "swinging") {
        this.hand.met = true;
        if (lumps.some((lump) => lump)) this.sturdy = false;
      }
      const energy = (impulse * speed) / 2;
      const strength = Math.min(Math.sqrt(energy / HARDEST), 1);
      if (strength > FAINTEST) {
        // Dust leaves on the side the blow came from.
        if (normal.dot(meeting) > 0) normal.negate();
        if ((point as Vector3).y < 0.03) normal.set(0, 1, 0);
        blows.push({ point, normal, strength });
      }
      if (!steel && speed < BREAK_FROM) return;
      const hit = lumps.filter((lump) => lump !== undefined);
      for (const lump of new Set(hit)) {
        const list = hurt.get(lump) ?? [];
        list.push({ point, energy: energy / hit.length, steel });
        hurt.set(lump, list);
      }
    });

    if (!this.sturdy) {
      let used = 0;
      for (const [lump, hits] of hurt) used += this.damage(lump, hits, before);
      if (used > 0) {
        // The hammer goes on through what it broke, with what is left.
        const was = before.get(hammer.handle)!;
        const had = (hammer.mass() * was.velocity.lengthSq()) / 2;
        const left = Math.sqrt(Math.max(1 - used / had, 0.12));
        hammer.setLinvel(was.velocity.multiplyScalar(left), true);
        hammer.setAngvel(was.spin.multiplyScalar(left), true);
      }
    }
    this.rest(seconds);
    return blows;
  }

  /** Cracks a lump, and lets go of what came loose. Returns what steel spent. */
  private damage(
    lump: Lump,
    hits: { point: Vector3; energy: number; steel: boolean }[],
    before: Map<number, { velocity: Vector3; spin: Vector3; middle: Vector3 }>
  ) {
    let used = 0;
    let spent = 0;
    let broke = false;
    for (const { point, energy, steel } of hits) {
      const result = this.cracks.hit(
        lump.pieces,
        toBody(lump.body, point),
        energy * (steel ? BITE.hammer : BITE.fall),
        this.random
      );
      spent += result.spent / (steel ? BITE.hammer : BITE.fall);
      if (steel) used += result.spent / BITE.hammer;
      broke ||= result.broke;
    }
    if (!broke) return 0;
    const parts = this.cracks.lumps(lump.pieces);
    if (parts.length < 2) return 0;

    // They go on as they were moving, less what it took to break them.
    const was = before.get(lump.body.handle)!;
    const had = (lump.body.mass() * was.velocity.lengthSq()) / 2;
    const left = had > 0 ? Math.sqrt(Math.max(1 - spent / had, 0.2)) : 1;
    const pose = { position: read(lump.body.translation()), turn: turnOf(lump.body) };
    this.removeLump(lump);
    for (const part of parts) {
      const { body } = this.addLump(part, pose);
      body.recomputeMassPropertiesFromColliders();
      const arm = read(body.worldCom()).sub(was.middle);
      const velocity = new Vector3().crossVectors(was.spin, arm).add(was.velocity);
      body.setLinvel(velocity.multiplyScalar(left), true);
      body.setAngvel(was.spin.clone().multiplyScalar(left), true);
    }
    return used;
  }

  private moveMends(seconds: number) {
    if (!this.mends) return;
    this.mends.time += seconds;
    if (this.mends.time >= MEND) this.stand();
  }

  /** Falls asleep once everything has all but stopped. */
  private rest(seconds: number) {
    // A held hammer hangs still, although the engine reports a little speed:
    // that is the hand making up for its weight.
    const head = read(this.hammer.translation());
    const hangs =
      this.hand.doing === "hovering" && head.distanceTo(this.lastHead) < 0.01 * seconds;
    this.lastHead = head;
    const bodies = this.lumps.map(({ body }) => body);
    if (!hangs) bodies.push(this.hammer);
    const still = bodies.every(
      (body) =>
        body.isSleeping() ||
        (read(body.linvel()).lengthSq() < 0.0009 && read(body.angvel()).lengthSq() < 0.02)
    );
    this.calm = still ? this.calm + seconds : 0;
    if (this.calm > 0.1 && this.sturdy) this.sturdy = false;
  }
}
