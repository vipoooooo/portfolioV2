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
  /** What hit it: the hammer, the ball, plaster, or one of the small blocks. */
  kind: "steel" | "ball" | "plaster" | "block";
  point: Vector3;
  /** What moved, so that one blow can be told from the next. */
  thing: number;
  /** How large that is, from 0, a crumb, to 1, the whole statue. */
  size: number;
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
const GRAVITY = { earth: 9.81, moon: 1.62 };
const STEP = 1 / 120;
/** While something is being struck. */
const FINE_STEP = 1 / 240;
/** While time is slowed down, so that it still moves smoothly. */
const FINEST_STEP = 1 / 960;
const PLASTER = 1600;
/** The foot has a heavy core, as top-heavy busts do, to keep it standing. */
const FOOT = 5200;
/** What the whole statue weighs, roughly. */
const WHOLE = 50;
const HEAD = { half: [0.06, 0.021, 0.021], mass: 1.45 } as const;
const HANDLE = { half: [0.014, 0.158, 0.0105], y: -0.146, mass: 0.2 } as const;
export const ROOM = { back: -0.8, front: 0.42, height: 3 };

/** Which things meet: pieces 1, floor 2, hammer's head 4, its handle 8, walls 16, blocks 32. */
const PIECE = (0x1 << 16) | 0x37;
const FLOOR = (0x2 << 16) | 0x2f;
const WALL = (0x10 << 16) | 0x2f;
const HAMMER = (0x4 << 16) | 0x33;
const BLOCK = (0x20 << 16) | 0x37;
/** On its way out of the head, it passes through plaster. */
const LEAVING = (0x20 << 16) | 0x32;
/** The ball meets what the hammer's head meets, and on its way in no walls. */
const BALL_GROUPS = (0x4 << 16) | 0x33;
const THROWN = (0x4 << 16) | 0x23;
/** A lump on its way to its neighbour touches nothing. */
const GLIDING = 0;
/** The handle would only get in the way of a swing. */
const WOOD = (0x8 << 16) | 0x12;
/**
 * A swing can reach out past the walls, which nobody can see. When it is only
 * carried, the hand keeps the hammer clear of the statue as well.
 */
const MEETS = { loose: 0xffffffff, swinging: 0xffffffef, carried: 0xffffffce };

/** Slower than this is a touch, not a blow. */
const BLOW_FROM = 0.7;
/** Putting something down is slower than this. */
const BREAK_FROM = 1.3;
/** How much of a blow goes into cracks: steel bites, a fall is spread out. */
const BITE = { steel: 0.9, ball: 0.5, plaster: 0.35 };
/** A blow of this many joules looks as hard as it gets. */
const HARDEST = 55;
/** Even a small piece that lands can be heard. */
const FAINTEST = 0.02;

/** What an arm can do to a hammer: metres per second, and radians, gained per second. */
const ARM = { push: 170, twist: 1500 };
const SLACK = 0.1;
const MEND = 0.85;
/** Where the hammer is put down. */
const PARK = new Vector3(0.36, 0.066, 0.2);
/** It stands on its head there, as such hammers do. */
const PARKED = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
const DROP_SPEED = 2.2;

/**
 * A small bowling ball: metres and kilograms, how fast the softest and the
 * hardest throw are, and how long to hold it for the hardest, in seconds.
 */
export const BALL = { radius: 0.085, mass: 5.5, slow: 2.8, fast: 10.5, full: 1.3 };
/** Where the hand holds it, and how far it winds back. */
const HELD = { y: 0.24, z: 0.72, back: 0.26, down: 0.05, late: 0.6 };
/** A hard shake of a phone: metres and radians, gained per second. */
const SHAKE = { push: 1.3, spin: 4.6 };
/**
 * A lump in the hand joins another where they broke apart, once these spots
 * are this near, in metres. How deep it hangs in the room counts for less,
 * because nobody can see or steer that well.
 */
const JOIN = { near: 0.11, apart: 0.15, depth: 0.5, time: 0.2, turn: 0.32 };

/** Small blocks hidden in the head: where they are, and how large, in metres. */
export const BLOCK_SIZE = 0.066;
const HIDDEN = [
  [-0.044, 0.425, 0.01], [0.044, 0.425, 0.01], [0, 0.49, 0.045],
  [-0.044, 0.5, -0.03], [0.044, 0.5, -0.03],
].map(([x, y, z]) => new Vector3(x, y, z));
const BLOCK_MASS = 0.12;
/** The pieces this close to the middle of the head cover them. */
const COVER = { middle: new Vector3(0, 0.465, 0), reach: 0.085 };
/** They fall out once this little of the cover still holds together. */
const OPEN_BELOW = 0.72;
/** How they leave: up and towards the viewer, in metres per second. */
const POP = { up: 1.1, out: 0.75, side: 0.55 };

type Hand =
  | { doing: "nothing" }
  | { doing: "holding"; body: RigidBody; held: Vector3; target: Vector3 }
  | { doing: "swinging"; plan: BlowPlan; time: number; met: boolean }
  | { doing: "parking"; time: number }
  | { doing: "hovering" }
  /** Once it is let go, its power is known. */
  | { doing: "aiming"; target: Vector3; time: number; power: number | null };

interface Pose {
  position: Vector3;
  turn: Quaternion;
}

/** A lump on its way to the one that it joins. */
interface Gliding {
  lump: Lump;
  to: Lump;
  from: Pose;
  time: number;
}

const easeInOut = (time: number) => {
  const t = Math.min(Math.max(time, 0), 1);
  return t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4;
};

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
  private mends: {
    from: Pose[];
    blocks: Pose[];
    ball: Vector3 | null;
    time: number;
  } | null = null;
  private gliding: Gliding[] = [];
  /** How many lumps were joined by hand since it was last whole. */
  joined = 0;
  /** What was near the lump when it was picked up: it is being taken away. */
  private leftBehind = new Set<Lump>();
  /** The lump that the one in the hand comes close to, and turns towards. */
  private towards: Lump | null = null;
  gravity = GRAVITY.earth;
  /** The bowling ball, once someone asked for it. */
  ball: RigidBody | null = null;
  /** How long ago it was thrown, in seconds. */
  private thrown = Infinity;
  private left = 1;
  /** The blocks that fell out of the head. */
  blocks: RigidBody[] = [];
  private leaving = new Set<RigidBody>();
  private readonly cover: number[];
  /** It survives its own way in, unless someone gets to it first. */
  private sturdy = false;
  private lastHead = new Vector3();
  private spare = 0;
  private calm = 0;

  constructor(
    engine: Engine,
    blueprint: Blueprint,
    random = Math.random,
    gold?: Uint8Array
  ) {
    this.engine = engine;
    this.blueprint = blueprint;
    this.random = random;
    this.world = new engine.World({ x: 0, y: -this.gravity, z: 0 });
    this.world.numSolverIterations = 6;
    this.events = new engine.EventQueue(true);
    this.cracks = new Cracks(blueprint.pieces.length, blueprint.bonds, gold);
    this.everything = blueprint.pieces.map((_, i) => i);
    this.cover = this.everything.filter(
      (piece) => this.middleOf(piece).distanceTo(COVER.middle) < COVER.reach
    );
    this.addPlace([5, 0.5, 5], [0, -0.5, 0], 0, FLOOR);
    this.addPlace([5, ROOM.height, 0.5], [0, ROOM.height, ROOM.back - 0.5]);
    this.addPlace([5, ROOM.height, 0.5], [0, ROOM.height, ROOM.front + 0.5]);
    this.hammer = this.makeHammer();
    this.stand();
  }

  /** Which joins are filled with gold. */
  get gold() {
    return this.cracks.gold;
  }

  /** The middle of a piece, in the whole statue. */
  private middleOf(piece: number) {
    const { h } = this.blueprint.pieces[piece];
    const middle = new Vector3();
    for (let c = 0; c < h.length; c += 3)
      middle.add(new Vector3(h[c], h[c + 1], h[c + 2]));
    return middle.divideScalar(h.length / 3);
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
    this.left = left;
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
    for (const body of this.bodies) {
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
    if (this.towards === lump) this.towards = null;
    this.world.removeRigidBody(lump.body);
    this.lumps = this.lumps.filter((other) => other !== lump);
  }

  /** Everything that can move. */
  private get bodies() {
    return [
      this.hammer,
      ...this.lumps.map(({ body }) => body),
      ...this.blocks,
      ...(this.ball ? [this.ball] : []),
    ];
  }

  /** The head is open: what was in it falls out, moving along with it. */
  private spill({ position, turn }: Pose, velocityAt: (point: Vector3) => Vector3) {
    const { RigidBodyDesc, ColliderDesc, ActiveEvents } = this.engine;
    const half = BLOCK_SIZE / 2;
    const round = 0.008;
    this.blocks = HIDDEN.map((spot) => {
      const at = spot.clone().applyQuaternion(turn).add(position);
      const velocity = velocityAt(at)
        .multiplyScalar(0.4)
        .add(new Vector3(
          (spot.x / 0.044 + this.random() - 0.5) * POP.side,
          POP.up * (0.8 + 0.4 * this.random()),
          POP.out * (0.7 + 0.6 * this.random())
        ));
      const spin = () => (this.random() - 0.5) * 12;
      const body = this.world.createRigidBody(
        RigidBodyDesc.dynamic()
          .setTranslation(at.x, at.y, at.z)
          .setRotation(turn)
          .setLinvel(velocity.x, velocity.y, velocity.z)
          .setAngvel({ x: spin(), y: spin(), z: spin() })
          .setCcdEnabled(true)
          .setAngularDamping(0.8)
      );
      this.world.createCollider(
        ColliderDesc.roundCuboid(half - round, half - round, half - round, round)
          .setMass(BLOCK_MASS)
          .setFriction(0.55)
          .setRestitution(0.3)
          .setCollisionGroups(LEAVING)
          .setActiveEvents(ActiveEvents.CONTACT_FORCE_EVENTS)
          .setContactForceEventThreshold(8),
        body
      );
      this.leaving.add(body);
      return body;
    });
  }

  /** Blocks that are clear of the plaster can touch it from now on. */
  private freeBlocks() {
    for (const body of this.leaving) {
      const collider = body.collider(0);
      const inside = this.world.intersectionWithShape(
        body.translation(), body.rotation(), collider.shape, undefined, (0x20 << 16) | 0x1
      );
      if (inside) continue;
      collider.setCollisionGroups(BLOCK);
      this.leaving.delete(body);
    }
  }

  private removeBlocks() {
    for (const body of this.blocks) {
      if (this.hand.doing === "holding" && this.hand.body === body)
        this.hand = { doing: "nothing" };
      this.world.removeRigidBody(body);
    }
    this.blocks = [];
    this.leaving.clear();
  }

  /** Where the blocks are, if they are out. */
  blockPoses(): Pose[] {
    if (!this.mends)
      return this.blocks.map((body) => ({
        position: read(body.translation()),
        turn: turnOf(body),
      }));
    const { blocks, time } = this.mends;
    // They are back before the head closes around them.
    const eased = easeInOut(time / MEND / 0.7);
    return blocks.map(({ position, turn }, i) => ({
      position: position.clone().lerp(HIDDEN[i], eased),
      turn: turn.clone().slerp(new Quaternion(), eased),
    }));
  }

  /** The whole statue, standing in the middle. */
  stand() {
    this.mends = null;
    this.gliding = [];
    this.joined = 0;
    this.next = null;
    this.sturdy = false;
    for (const lump of [...this.lumps]) this.removeLump(lump);
    this.removeBlocks();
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
    const blocks = this.blockPoses();
    for (const lump of [...this.lumps]) this.removeLump(lump);
    this.removeBlocks();
    this.next = null;
    this.hand = { doing: "parking", time: 0 };
    this.gliding = [];
    this.ball?.collider(0).setCollisionGroups(BALL_GROUPS);
    this.thrown = Infinity;
    this.mends = {
      from, blocks, time: 0,
      ball: this.ball && read(this.ball.translation()),
    };
    this.wake();
  }

  setMoon(moon: boolean) {
    this.gravity = moon ? GRAVITY.moon : GRAVITY.earth;
    this.world.gravity = { x: 0, y: -this.gravity, z: 0 };
    for (const body of this.bodies) body.wakeUp();
    this.wake();
  }

  /** Where the ball lies when nobody uses it. */
  private get ballSpot() {
    return new Vector3(-Math.min(0.38, this.left - 0.14), BALL.radius, 0.18);
  }

  /** Puts the ball in the room, if it is not there yet. */
  bringBall() {
    if (this.ball) return;
    const { RigidBodyDesc, ColliderDesc, ActiveEvents } = this.engine;
    const { x, y, z } = this.ballSpot;
    this.ball = this.world.createRigidBody(
      RigidBodyDesc.dynamic()
        .setTranslation(x, y + 0.12, z)
        .setCcdEnabled(true)
        .setLinearDamping(0.15)
        .setAngularDamping(1.6)
    );
    this.world.createCollider(
      ColliderDesc.ball(BALL.radius)
        .setMass(BALL.mass)
        .setFriction(0.4)
        .setRestitution(0.15)
        .setCollisionGroups(BALL_GROUPS)
        .setActiveEvents(ActiveEvents.CONTACT_FORCE_EVENTS)
        .setContactForceEventThreshold(30),
      this.ball
    );
    this.wake();
  }

  /** Picks the ball up, to throw it at a point. It gets stronger from now on. */
  aim(point: Vector3) {
    if (this.mends) return;
    this.bringBall();
    this.letGo();
    // On its way to the hand it touches nothing.
    this.ball!.collider(0).setCollisionGroups(GLIDING);
    this.thrown = Infinity;
    this.hand = { doing: "aiming", target: point.clone(), time: 0, power: null };
    this.wake();
  }

  aimAt(point: Vector3) {
    if (this.hand.doing === "aiming" && this.hand.power === null) this.hand.target.copy(point);
  }

  /** How hard it would be thrown now, from 0 to 1, or null if nobody aims. */
  get power() {
    if (this.hand.doing !== "aiming" || this.hand.power !== null) return null;
    return Math.min(this.hand.time / BALL.full, 1);
  }

  /** What the ball would be thrown at. */
  get target() {
    return this.hand.doing === "aiming" ? this.hand.target : null;
  }

  /** Lets the ball go, as soon as it has reached the hand. */
  bowl() {
    if (this.hand.doing === "aiming") this.hand.power ??= this.power;
  }

  /** Changes one's mind: the ball rolls back to its place. */
  putBall() {
    if (this.power === null) return;
    this.hand = { doing: "nothing" };
    this.toss(this.ballSpot, 2.2);
  }

  /** Sends the ball to a point in an arc: the slower, the higher. */
  private toss(point: Vector3, speed: number) {
    const ball = this.ball!;
    const way = point.clone().sub(read(ball.translation()));
    const time = Math.max(way.length() / speed, 0.02);
    const { x, y, z } = way.divideScalar(time);
    ball.setLinvel({ x, y: y + (this.gravity * time) / 2, z }, true);
    // It rolls forward in the air.
    ball.setAngvel({ x: -speed * 1.6, y: 0, z: 0 }, true);
    ball.collider(0).setCollisionGroups(THROWN);
    this.thrown = 0;
    this.wake();
  }

  /** The ball hangs low in front of the viewer, and swings back as it gains strength. */
  private holdBall(hand: Extract<Hand, { doing: "aiming" }>, seconds: number) {
    const ball = this.ball!;
    hand.time += seconds;
    const power = hand.power ?? this.power ?? 0;
    const eased = 1 - (1 - power) ** 2;
    const goal = new Vector3(
      hand.target.x * 0.4, HELD.y - HELD.down * eased, HELD.z + HELD.back * eased
    );
    // An arm at full strength trembles a little.
    if (power === 1) goal.x += Math.sin(hand.time * 70) * 0.003;
    const away = goal.sub(read(ball.translation()));
    if (hand.power !== null && (away.length() < 0.12 || hand.time > HELD.late)) {
      const { target } = hand;
      this.hand = { doing: "nothing" };
      this.sturdy = false;
      this.toss(target, BALL.slow + (BALL.fast - BALL.slow) * power);
      return;
    }
    away.multiplyScalar(14).clampLength(0, 7);
    away.y += this.gravity * seconds;
    ball.setLinvel(away, true);
    ball.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** Once it is in the room, the ball stays in. */
  private catchBall(seconds: number) {
    if (!this.ball || this.thrown === Infinity) return;
    this.thrown += seconds;
    const at = this.ball.translation();
    const front = ROOM.front - BALL.radius;
    if (at.z > front && this.thrown < 1) return;
    if (at.z > front) this.ball.setTranslation({ ...at, z: front }, true);
    this.ball.collider(0).setCollisionGroups(BALL_GROUPS);
    this.thrown = Infinity;
  }

  /** The whole room jolts, sideways and with a force from 0 to 1. */
  shake(push: Vector3) {
    if (this.mends) return;
    this.sturdy = false;
    const force = push.length();
    const tip = new Vector3().crossVectors(new Vector3(0, 1, 0), push);
    for (const body of this.bodies) {
      if (!body.isDynamic()) continue;
      const go = read(body.linvel()).addScaledVector(push, SHAKE.push);
      go.y += 0.5 * force * force;
      body.setLinvel(go, true);
      // Small things only slide and hop; tall ones go over.
      body.setAngvel(read(body.angvel()).addScaledVector(tip, SHAKE.spin), true);
    }
    this.wake();
  }

  /** How far apart the spots are where two lumps once held together. */
  private gapsAround(lump: Lump) {
    const gaps = new Map<Lump, number>();
    for (const piece of lump.pieces)
      for (const [a, b, , x, y, z] of this.cracks.around(piece)) {
        const other = this.lumpOf[a === piece ? b : a];
        if (other === lump) continue;
        const spot = new Vector3(x, y, z);
        const away = toRoom(lump.body, spot).sub(toRoom(other.body, spot));
        away.z *= JOIN.depth;
        gaps.set(other, Math.min(gaps.get(other) ?? Infinity, away.length()));
      }
    return gaps;
  }

  /** Lumps that the hand brings together start to join. */
  private seek() {
    const { hand } = this;
    this.towards = null;
    if (hand.doing !== "holding") return;
    const held = this.lumps.find(({ body }) => body === hand.body);
    if (!held || this.gliding.some(({ lump }) => lump === held)) return;
    let closest = JOIN.turn;
    for (const [other, gap] of this.gapsAround(held)) {
      if (gap < closest && !this.leftBehind.has(other) && other.body.mass() > held.body.mass()) {
        closest = gap;
        this.towards = other;
      }
      if (gap > JOIN.apart) this.leftBehind.delete(other);
      if (gap > JOIN.near || this.leftBehind.has(other)) continue;
      if (this.gliding.some(({ lump, to }) => lump === other || to === other)) continue;
      // The lighter one goes to the heavier one.
      const [lump, to]: [Lump, Lump] =
        held.body.mass() < other.body.mass() ? [held, other] : [other, held];
      // Others are still on their way to it, so it has to wait for them.
      if (lump === held && this.gliding.some((glide) => glide.to === held)) continue;
      const from = { position: read(lump.body.translation()), turn: turnOf(lump.body) };
      if (lump === held) this.hand = { doing: "nothing" };
      lump.body.setBodyType(this.engine.RigidBodyType.KinematicPositionBased, true);
      this.meet(lump, GLIDING);
      this.gliding.push({ lump, to, from, time: 0 });
      if (lump === held) return;
    }
  }

  private glide(seconds: number) {
    for (const each of [...this.gliding]) {
      const { lump, to, from } = each;
      if (!this.lumps.includes(lump)) {
        this.gliding = this.gliding.filter((other) => other !== each);
        continue;
      }
      if (!this.lumps.includes(to)) {
        // What it was going to has just been broken: it falls.
        this.gliding = this.gliding.filter((other) => other !== each);
        lump.body.setBodyType(this.engine.RigidBodyType.Dynamic, true);
        this.meet(lump, PIECE);
        continue;
      }
      each.time += seconds;
      const eased = 1 - (1 - Math.min(each.time / JOIN.time, 1)) ** 3;
      lump.body.setTranslation(from.position.clone().lerp(read(to.body.translation()), eased), true);
      lump.body.setRotation(from.turn.clone().slerp(turnOf(to.body), eased), true);
      if (each.time >= JOIN.time) this.unite(each);
    }
  }

  /** Two lumps become one, which moves on as the heavier one did. */
  private unite({ lump, to }: Gliding) {
    const { hand } = this;
    const pose = { position: read(to.body.translation()), turn: turnOf(to.body) };
    const [velocity, spin] = [read(to.body.linvel()), read(to.body.angvel())];
    const held = hand.doing === "holding" && hand.body === to.body ? hand : null;
    this.cracks.join(lump.pieces, to.pieces);
    this.gliding = this.gliding.filter((other) => other.lump !== lump);
    this.removeLump(lump);
    this.removeLump(to);
    const whole = this.addLump([...to.pieces, ...lump.pieces], pose);
    whole.body.setLinvel(velocity, true);
    whole.body.setAngvel(spin, true);
    for (const other of this.gliding) if (other.to === to) other.to = whole;
    if (held) this.hand = { ...held, body: whole.body };
    this.joined++;
  }

  private meet({ body }: Lump, groups: number) {
    for (let i = 0; i < body.numColliders(); i++) body.collider(i).setCollisionGroups(groups);
  }

  get mending() {
    return this.mends !== null;
  }

  /** Nothing moves, and nothing will until something is touched. */
  get resting() {
    const idle = this.hand.doing === "nothing" || this.hand.doing === "hovering";
    return this.calm > 0.4 && idle && !this.mends && !this.gliding.length;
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
      const eased = easeInOut((time / MEND - height * 0.3) / 0.7);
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

  /** What a ray from the eye meets first: a piece, or whatever else is wanted. */
  look(
    from: Vector3,
    direction: Vector3,
    { hammer = false, blocks = false } = {}
  ) {
    const ray = new this.engine.Ray(from, direction);
    const hit = this.world.castRayAndGetNormal(
      ray, 20, true, undefined, (0x2 << 16) | (hammer ? 0xd : 0x1) | (blocks ? 0x20 : 0)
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
      const at = toRoom(lump.body, this.middleOf(piece));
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
    if (["swinging", "holding", "aiming"].includes(this.hand.doing)) return;
    if (point) this.hand = { doing: "hovering" };
    else if (this.hand.doing === "hovering") this.hand = { doing: "parking", time: 0 };
    this.wake();
  }

  grab(body: RigidBody, point: Vector3) {
    this.leftBehind.clear();
    for (const lump of this.lumps) {
      if (lump.body !== body) continue;
      for (const [other, gap] of this.gapsAround(lump))
        if (gap < JOIN.apart) this.leftBehind.add(other);
    }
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
  advance(seconds: number, pace = 1): Blow[] {
    const blows: Blow[] = [];
    this.spare = Math.min(this.spare + seconds, 0.05);
    this.seek();
    for (;;) {
      const step =
        pace < 0.3 ? FINEST_STEP
        : pace < 1 || this.hand.doing === "swinging" ? FINE_STEP
        : STEP;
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
    wanted.y += this.gravity * seconds;
    steer(this.hammer, wanted, wantedSpin, {
      push: ARM.push * strength * seconds,
      twist: ARM.twist * strength * seconds,
    });
  }

  private useHand(seconds: number) {
    const { hand } = this;
    const held =
      hand.doing === "nothing" || hand.doing === "holding" || hand.doing === "aiming"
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
      if (this.towards) {
        // Nobody can turn a thing with a mouse, so it finds the way round itself.
        const turn = turnOf(this.towards.body).multiply(turnOf(hand.body).invert());
        if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
        const spin = new Vector3(turn.x, turn.y, turn.z);
        if (spin.lengthSq() > 1e-10) spin.setLength(2 * Math.acos(Math.min(turn.w, 1)) * 9);
        hand.body.setAngvel(spin, true);
      }
    } else if (hand.doing === "aiming") {
      this.holdBall(hand, seconds);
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
    const before = new Map(
      this.bodies.map((body) => [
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
    this.catchBall(seconds);
    this.freeBlocks();

    /** How fast a point of something moved just before the step. */
    const speedAt = (collider: Collider, point: Vector3) => {
      const was = before.get(collider.parent()?.handle ?? -1);
      if (!was) return new Vector3();
      return new Vector3()
        .crossVectors(was.spin, point.clone().sub(was.middle))
        .add(was.velocity);
    };

    const blows: Blow[] = [];
    const hurt = new Map<Lump, { point: Vector3; energy: number; by: Blow["kind"] }[]>();
    this.events.drainContactForceEvents((event) => {
      const one = world.getCollider(event.collider1());
      const two = world.getCollider(event.collider2());
      const impulse = event.totalForceMagnitude() * seconds;
      const lumps = [one, two].map((c) => this.lumpAt.get(c.handle));
      const steel = [one, two].some((c) => c.parent()?.handle === hammer.handle);
      const { ball } = this;
      const bowled = !!ball && [one, two].some((c) => c.parent()?.handle === ball.handle);
      const by = steel ? "steel" : bowled ? "ball" : "plaster";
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
      const small = [one, two].find((c) =>
        this.blocks.some((body) => body.handle === c.parent()?.handle)
      );
      if (small) {
        // Far too light to hurt anything, but it can be heard.
        blows.push({
          kind: "block", thing: small.handle, size: 0,
          point, normal, strength: Math.min(speed / 5, 1),
        });
        return;
      }
      const energy = (impulse * speed) / 2;
      const strength = Math.min(Math.sqrt(energy / HARDEST), 1);
      if (strength > FAINTEST) {
        // Dust leaves on the side the blow came from.
        if (normal.dot(meeting) > 0) normal.negate();
        if ((point as Vector3).y < 0.03) normal.set(0, 1, 0);
        const [lump] = lumps
          .filter((other) => other !== undefined)
          .sort((a, b) => a.body.mass() - b.body.mass());
        blows.push({
          kind: by,
          thing: steel
            ? hammer.handle
            : ((bowled ? ball?.handle : lump?.body.handle) ?? 0),
          size: lump ? Math.min(Math.cbrt(lump.body.mass() / WHOLE), 1) : 0,
          point, normal, strength,
        });
      }
      if (!steel && speed < BREAK_FROM) return;
      const hit = lumps.filter((lump) => lump !== undefined);
      for (const lump of new Set(hit)) {
        const list = hurt.get(lump) ?? [];
        list.push({ point, energy: energy / hit.length, by });
        hurt.set(lump, list);
      }
    });

    if (!this.sturdy) {
      const used = { steel: 0, ball: 0 };
      for (const [lump, hits] of hurt) {
        const spent = this.damage(lump, hits, before);
        used.steel += spent.steel;
        used.ball += spent.ball;
      }
      this.goThrough(hammer, used.steel, before);
      if (this.ball) this.goThrough(this.ball, used.ball, before);
    }
    this.glide(seconds);
    this.rest(seconds);
    return blows;
  }

  /** What strikes goes on through what it broke, with what is left. */
  private goThrough(
    body: RigidBody,
    used: number,
    before: Map<number, { velocity: Vector3; spin: Vector3 }>
  ) {
    const was = before.get(body.handle);
    if (!was || !(used > 0)) return;
    const had = (body.mass() * was.velocity.lengthSq()) / 2;
    const left = Math.sqrt(Math.max(1 - used / had, 0.12));
    body.setLinvel(was.velocity.multiplyScalar(left), true);
    body.setAngvel(was.spin.multiplyScalar(left), true);
  }

  /** Cracks a lump, and lets go of what came loose. Returns what each spent. */
  private damage(
    lump: Lump,
    hits: { point: Vector3; energy: number; by: Blow["kind"] }[],
    before: Map<number, { velocity: Vector3; spin: Vector3; middle: Vector3 }>
  ) {
    const used = { steel: 0, ball: 0 };
    let spent = 0;
    let broke = false;
    for (const { point, energy, by } of hits) {
      const bite = by === "steel" || by === "ball" ? BITE[by] : BITE.plaster;
      const result = this.cracks.hit(
        lump.pieces,
        toBody(lump.body, point),
        energy * bite,
        this.random
      );
      spent += result.spent / bite;
      if (by === "steel" || by === "ball") used[by] += result.spent / bite;
      broke ||= result.broke;
    }
    if (!broke) return { steel: 0, ball: 0 };
    const parts = this.cracks.lumps(lump.pieces);
    if (parts.length < 2) return { steel: 0, ball: 0 };

    // They go on as they were moving, less what it took to break them.
    const was = before.get(lump.body.handle)!;
    const had = (lump.body.mass() * was.velocity.lengthSq()) / 2;
    const left = had > 0 ? Math.sqrt(Math.max(1 - spent / had, 0.2)) : 1;
    const pose = { position: read(lump.body.translation()), turn: turnOf(lump.body) };
    this.removeLump(lump);
    const covers = [...this.lumps.map(({ pieces }) => pieces), ...parts].map(
      (part) => part.filter((piece) => this.cover.includes(piece)).length
    );
    if (!this.blocks.length && Math.max(...covers) < this.cover.length * OPEN_BELOW)
      this.spill(pose, (point) =>
        new Vector3()
          .crossVectors(was.spin, point.clone().sub(was.middle))
          .add(was.velocity)
      );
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
    if (this.ball && this.mends.ball) {
      const eased = easeInOut(this.mends.time / MEND);
      this.ball.setTranslation(this.mends.ball.clone().lerp(this.ballSpot, eased), true);
      this.ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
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
    const bodies = this.bodies.filter((body) => !hangs || body !== this.hammer);
    const still = bodies.every(
      (body) =>
        body.isSleeping() ||
        (read(body.linvel()).lengthSq() < 0.0009 && read(body.angvel()).lengthSq() < 0.02)
    );
    this.calm = still ? this.calm + seconds : 0;
    if (this.calm > 0.1 && this.sturdy) this.sturdy = false;
  }
}
