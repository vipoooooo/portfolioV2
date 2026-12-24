import { Vector3 } from "three";
import type { Blow } from "./room";

/** A puff of plaster dust, or a chip of plaster. */
export interface Bit {
  kind: "dust" | "chip";
  position: Vector3;
  velocity: Vector3;
  /** Radius in metres. */
  size: number;
  angle: number;
  turning: number;
  age: number;
  life: number;
}

const MOST = { dust: 60, chip: 150 };
const GRAVITY = 9.81;

/** How hard the hardest of these was, from 0 to 1. */
export const strengthOf = (blows: Blow[]) =>
  Math.max(0, ...blows.map(({ strength }) => strength));

const between = (low: number, high: number) =>
  low + Math.random() * (high - low);

/** What flies out of the points that were hit. */
export const burst = (blows: Blow[]): Bit[] => {
  const strength = strengthOf(blows);
  // Most of it comes from the hardest blows.
  const hard = blows.filter((blow) => blow.strength > strength / 2);
  if (!hard.length) return [];

  const make = (kind: Bit["kind"]): Bit => {
    const { point, normal } = hard[Math.floor(Math.random() * hard.length)];
    // Dust is squeezed out along the surface; chips are kicked off it.
    const out = new Vector3(between(-1, 1), between(-1, 1), between(-0.6, 0.6));
    out.addScaledVector(normal, -out.dot(normal)).normalize();
    const dusty = kind === "dust";
    const speed = (dusty ? between(0.4, 2.1) : between(0.3, 1.7)) * (0.35 + strength);
    const kick = (dusty ? between(0.02, 0.32) : between(0.8, 2.9)) * (0.35 + strength);
    return {
      kind,
      position: point
        .clone()
        .addScaledVector(normal, dusty ? 0.03 : 0.01)
        .addScaledVector(out, between(0, 0.08)),
      velocity: out.multiplyScalar(speed).addScaledVector(normal, kick),
      size: dusty
        ? between(0.02, 0.05) * (0.6 + 0.5 * strength)
        : 0.004 + 0.013 * Math.random() ** 2,
      angle: between(0, 6.28),
      turning: dusty ? between(-0.7, 0.7) : between(-14, 14),
      age: 0,
      life: dusty ? between(0.45, 1.05) : between(1.1, 2.2),
    };
  };
  return [
    ...Array.from({ length: Math.round(1 + 17 * strength) }, () => make("dust")),
    ...Array.from({ length: Math.round(26 * strength ** 1.5) }, () => make("chip")),
  ];
};

/**
 * One blow lasts for several moments. Only the first of them throws things
 * up, unless a harder one follows. Returns the strength to answer to, or 0.
 */
export const makeEar = () => {
  let ringing = 0;
  return (blows: Blow[], seconds: number) => {
    ringing *= Math.exp(-7 * seconds);
    const strength = strengthOf(blows);
    if (strength < ringing + 0.08) return 0;
    ringing = strength;
    return strength;
  };
};

/** Moves every bit on, and drops the ones that are over. */
export const stepBits = (bits: Bit[], seconds: number, gravity = GRAVITY): Bit[] => {
  for (const bit of bits) {
    const { position, velocity } = bit;
    bit.age += seconds;
    bit.angle += bit.turning * seconds;
    if (bit.kind === "dust") {
      // Air stops dust almost at once; after that it only drifts up.
      velocity.multiplyScalar(Math.exp(-4.2 * seconds));
      velocity.y += 0.16 * seconds;
    } else {
      velocity.y -= gravity * seconds;
    }
    position.addScaledVector(velocity, seconds);
    if (bit.kind === "chip" && position.y < bit.size) {
      position.y = bit.size;
      velocity.y *= -0.32;
      velocity.x *= 0.62;
      velocity.z *= 0.62;
      bit.turning *= 0.5;
    }
  }
  const left = bits.filter(({ age, life }) => age < life);
  const kinds = { dust: 0, chip: 0 };
  // The newest are at the end, so the oldest go first when there are too many.
  return left
    .reverse()
    .filter(({ kind }) => ++kinds[kind] <= MOST[kind])
    .reverse();
};

/** Dust thickens quickly and thins slowly. */
export const dustLook = ({ age, life, size }: Bit) => {
  const t = age / life;
  return {
    size: size * (1 + 3.2 * (1 - (1 - t) ** 3)),
    opacity: Math.min(t / 0.06, 1) * (1 - t) ** 1.6,
  };
};

/** Chips lie there for a moment, then shrink away. */
export const chipLook = ({ age, life, size }: Bit) =>
  size * Math.min((life - age) / 0.3, 1);

export const LIMITS = MOST;
