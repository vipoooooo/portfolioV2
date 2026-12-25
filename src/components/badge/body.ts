import type RAPIER from "@dimforge/rapier3d-compat";
import type { RigidBody } from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 } from "three";
import { CARD, inRoom, SLOT, STRAP, THICK, UNIT } from "./sizes";

type Engine = typeof RAPIER;

/** The wall that it hangs against, a little behind it. */
export const WALL = -0.6;
/**
 * The cord comes off a reel above the picture, as on a real pass: pull and it
 * gets longer, let go and it winds the card up again.
 */
const CORD = 5;
const STEP = 1 / 240;
const GRAVITY = 80;
const MASS = { card: 1, strap: 0.12 };
const WEIGHT = (MASS.card + MASS.strap) * GRAVITY;
/** How hard the reel pulls, and how much it brakes. */
const REEL = { pull: 56, brake: 2.4 };
/** The hand that holds the card, and the one that shows it. */
const [GRIP, SHOW] = [18, 10];
/** The cord turns the card back to its front. */
const UNTWIST = 22;
/** What keeps the strap lined up with the hole that it goes through. */
const LINE = 3;
/** Air. Without motion it is as thick as honey. */
const AIR = { free: [0.45, 1.2], still: [4.2, 6], fall: 5 } as const;
/** The dry rubbing of cord and strap, which ends a small swing for good. */
const RUB = { much: 3.2, under: 0.7 };
/** Slower than this for so long, in seconds, and it hangs still. */
const [SLOW, QUIET] = [0.05, 0.3];
const HIGH = 8;

/** The card met the wall. From 0 to 1. */
export type Knock = number;
interface Pose {
  at: Vector3;
  turn: Quaternion;
}

/** Where the strap goes around the edge of the hole. */
const [holeX, holeY] = inRoom(SLOT.x, SLOT.y - SLOT.height / 2 + 2);
export const HOLE = new Vector3(holeX, holeY, 0);
const HALF = STRAP.length / 2;
const REST = { strap: new Vector3(holeX, holeY + HALF, 0), top: new Vector3(holeX, holeY + 2 * HALF, 0) };
export const REEL_AT = REST.top.clone().add(new Vector3(0, CORD + WEIGHT / REEL.pull, 0));

/** Between two turns that are almost the same; `angleTo` is too coarse there. */
const apart = (a: Quaternion, b: Quaternion) => 2 * Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const FRONT = new Vector3(0, 0, 1);
const SIDE = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
/** How long it takes to turn around once, and to its back, in seconds. */
const [ROUND, HALFWAY] = [0.8, 0.6];

export const makeBody = (engine: Engine, still = false) => {
  const world = new engine.World({ x: 0, y: -GRAVITY, z: 0 });
  world.timestep = STEP;
  world.integrationParameters.numSolverIterations = 8;
  const events = new engine.EventQueue(true);
  const air = still ? AIR.still : AIR.free;

  world.createCollider(engine.ColliderDesc.cuboid(60, 60, 1).setTranslation(0, 0, WALL - 1).setFriction(0.35));
  const make = (at: Vector3, damping: number) =>
    world.createRigidBody(
      engine.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, at.z)
        .setLinearDamping(air[0])
        .setAngularDamping(damping)
        .setCanSleep(false)
        .setCcdEnabled(true)
    );
  const card = make(new Vector3(), air[1]);
  const strap = make(REST.strap, 7);
  // They only meet the wall, never each other: 1 is a part, 2 the wall.
  const parts = (0x1 << 16) | 0xfffe;
  world.createCollider(
    engine.ColliderDesc.cuboid(CARD.width / 2 / UNIT, CARD.height / 2 / UNIT, THICK / 2)
      .setMass(MASS.card)
      .setRestitution(0.32)
      .setFriction(0.35)
      .setCollisionGroups(parts)
      .setActiveEvents(engine.ActiveEvents.COLLISION_EVENTS),
    card
  );
  world.createCollider(
    engine.ColliderDesc.cuboid(STRAP.width / 2, HALF, 0.09).setMass(MASS.strap).setCollisionGroups(parts),
    strap
  );
  world.createImpulseJoint(engine.JointData.spherical(HOLE, { x: 0, y: -HALF, z: 0 }), card, strap, true);

  const pose = (body: RigidBody, into: Pose) => {
    into.at.copy(body.translation() as Vector3);
    into.turn.copy(body.rotation() as Quaternion);
  };
  const seen: { card: Pose; strap: Pose } = {
    card: { at: new Vector3(), turn: new Quaternion() },
    strap: { at: new Vector3(), turn: new Quaternion() },
  };
  const top = new Vector3();
  const look = () => {
    pose(card, seen.card);
    pose(strap, seen.strap);
    top.set(0, HALF, 0).applyQuaternion(seen.strap.turn).add(seen.strap.at);
  };
  look();

  const [anchor, wanted] = [REEL_AT.clone(), new Vector3()];
  const was = { at: new Vector3(), turn: new Quaternion(), top: new Vector3() };

  let grip: { at: Vector3; to: Vector3 } | null = null;
  let place: Vector3 | null = null;
  /** How much of its turn is still to come, from 1 to 0. */
  let round = 0;
  /** It is held with its back to the viewer. */
  let over = false;
  let falling = false;
  let quiet = 0;
  let owed = 0;

  const [wish, miss] = [new Quaternion(), new Quaternion()];
  const [force, spin, a, b] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const speedAt = (body: RigidBody, point: Vector3) =>
    b.copy(body.velocityAtPoint(point) as Vector3);

  /** The cord can pull, but never push. */
  const reel = () => {
    // The reel comes along with the hand that shows the card, and goes back.
    wanted.copy(REEL_AT);
    if (place) wanted.set(place.x + HOLE.x, place.y + REEL_AT.y, place.z);
    anchor.lerp(wanted, 1 - Math.exp(-(place ? 9 : 5) * STEP));
    force.copy(anchor).sub(top);
    const long = Math.max(force.length(), 0.001);
    force.divideScalar(long);
    if (place) force.multiplyScalar(4);
    else {
      const out = long - CORD;
      const brake = -force.dot(speedAt(strap, top)) * REEL.brake * (still ? 4 : 1);
      force.multiplyScalar(out > 0 ? Math.max(out * REEL.pull + brake, 0) : 0);
    }
    strap.applyImpulseAtPoint(force.multiplyScalar(STEP), top, true);
  };

  /** Back to the front, the short way, also from behind. */
  const untwist = () => {
    a.copy(FRONT).applyQuaternion(seen.card.turn);
    spin.crossVectors(a, FRONT);
    if (a.z < 0) spin.normalize();
    // Exactly from behind there is no short way: then it goes to the right.
    if (a.z < 0 && spin.lengthSq() < 0.5) spin.set(0, 1, 0);
    // A hand that shows the back is stronger than the cord.
    if (!over) card.applyTorqueImpulse(spin.multiplyScalar(UNTWIST * STEP), true);
    a.copy(SIDE).applyQuaternion(seen.card.turn);
    b.copy(SIDE).applyQuaternion(seen.strap.turn);
    spin.crossVectors(b, a).multiplyScalar(LINE * STEP);
    strap.applyTorqueImpulse(spin, true);
    card.applyTorqueImpulse(spin.negate(), true);
  };

  const pullGrip = ({ at, to }: { at: Vector3; to: Vector3 }) => {
    const point = a.copy(at).applyQuaternion(seen.card.turn).add(seen.card.at);
    force.copy(to).sub(point).multiplyScalar(GRIP * GRIP);
    force.addScaledVector(speedAt(card, point), -1.7 * GRIP);
    card.applyImpulseAtPoint(force.multiplyScalar(MASS.card * STEP), point, true);
  };

  /** Holds it before the viewer, without a swing. */
  const present = (to: Vector3) => {
    const fast = still ? SHOW * 1.6 : SHOW;
    force.copy(to).sub(seen.card.at).multiplyScalar(fast * fast).addScaledVector(card.linvel() as Vector3, -2 * fast);
    // The reel still pulls a little at the strap.
    force.y += GRAVITY - 6;
    card.setLinvel(b.copy(card.linvel() as Vector3).addScaledVector(force, STEP), true);
    round = Math.max(round - STEP / (over ? HALFWAY : ROUND), 0);
    const eased = round * round * (3 - 2 * round);
    wish.setFromAxisAngle(UP, over ? Math.PI * (1 - eased) : 2 * Math.PI * eased);
    // What is missing between how it is turned, and how it should be.
    const { x, y, z, w } = miss.copy(seen.card.turn).invert().premultiply(wish);
    const way = w < 0 ? -1 : 1;
    spin.set(x, y, z).multiplyScalar(2 * way * fast * fast).addScaledVector(card.angvel() as Vector3, -2 * fast);
    card.setAngvel(b.copy(card.angvel() as Vector3).addScaledVector(spin, STEP), true);
  };

  const advance = (): Knock => {
    const [v, w] = [card.linvel(), card.angvel()];
    const speed = Math.hypot(v.x, v.y, v.z) + Math.hypot(w.x, w.y, w.z);
    const rub = grip || place ? 0 : RUB.much / (1 + (speed / RUB.under) ** 2);
    card.setLinearDamping((falling ? AIR.fall : air[0]) + rub);
    card.setAngularDamping(air[1] + rub);
    const toWall = Math.max(-v.z, 0) + 1.5 * Math.hypot(w.x, w.y);
    reel();
    untwist();
    if (grip) pullGrip(grip);
    if (place) present(place);
    world.step(events);
    look();
    let knock = 0;
    events.drainCollisionEvents((_one, _two, started) => {
      if (started) knock = Math.min(toWall / 14, 1);
    });
    if (seen.card.at.y < 0.5) falling = false;
    return knock;
  };

  const wake = () => {
    quiet = 0;
  };

  return {
    card: seen.card,
    strap: seen.strap,
    /** The end of the strap, where the cord holds it. */
    top,
    /** Where the cord comes from. */
    reel: anchor,
    /** Nothing moves any more, so nothing has to be drawn. */
    get resting() {
      return quiet >= QUIET;
    },
    /** What happened, one entry for every time that it met the wall. */
    step: (seconds: number): Knock[] => {
      const knocks: Knock[] = [];
      if (quiet >= QUIET) return knocks;
      was.at.copy(seen.card.at);
      was.turn.copy(seen.card.turn);
      was.top.copy(top);
      owed = Math.min(owed + seconds, 0.05);
      while (owed >= STEP) {
        owed -= STEP;
        const knock = advance();
        if (knock > 0.02) knocks.push(knock);
      }
      // The engine's own speeds never get to nothing, so what counts is the way.
      const way = seen.card.at.distanceTo(was.at) + apart(seen.card.turn, was.turn) + top.distanceTo(was.top);
      const near = anchor.distanceTo(wanted) < 0.02 && (place ? seen.card.at.distanceTo(place) < 0.03 : seen.card.at.length() < 0.05);
      const slow = way < SLOW * seconds;
      quiet = slow && near && !grip ? quiet + seconds : 0;
      return knocks;
    },
    /** Takes hold of it, at a point in the room. */
    grab: (point: Vector3) => {
      const at = point.clone().sub(seen.card.at).applyQuaternion(seen.card.turn.clone().invert());
      grip = { at, to: point.clone() };
      wake();
    },
    drag: (to: Vector3) => {
      grip?.to.copy(to);
    },
    release: () => {
      grip = null;
      wake();
    },
    /** Where the hand holds it now, in the room. */
    held: () => grip && grip.at.clone().applyQuaternion(seen.card.turn).add(seen.card.at),
    /**
     * Brings it to a place before the viewer, or lets it hang again. On the way
     * it turns around once, or only halfway, to its back.
     */
    show: (to: Vector3 | null, turn: "around" | "over" | null = null) => {
      const before = over;
      over = !!to && turn === "over";
      // It may already lie on its back, and only move a little.
      round = to && turn && !still && !(before && over) ? 1 : 0;
      // Without motion the other side is simply there.
      if (still && before !== over) {
        const side = wish.setFromAxisAngle(UP, over ? Math.PI : 0);
        for (const body of [card, strap]) body.setRotation(side, true);
      }
      place = to?.clone() ?? null;
      grip = null;
      strap.setGravityScale(place ? 0 : 1, true);
      strap.setAngularDamping(place ? 16 : 7);
      wake();
    },
    /** A push at a point, for a pointer that passes by. */
    push: (point: Vector3, much: Vector3) => {
      if (place || grip) return;
      card.applyImpulseAtPoint(much, point, true);
      wake();
    },
    /** Lets it fall in, from so high that it comes from outside the picture. */
    drop: (high = HIGH) => {
      falling = true;
      for (const [body, at] of [[card, new Vector3()], [strap, REST.strap]] as const) {
        body.setTranslation({ x: at.x, y: at.y + high, z: at.z }, true);
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
      look();
      wake();
    },
    dispose: () => {
      events.free();
      world.free();
    },
  };
};
export type Body = ReturnType<typeof makeBody>;
