import deck from "./deck.json";

/**
 * The arm turns around a pivot beside the platter, so the needle draws a
 * bow over the record. Angles are in radians: 0 points straight to the
 * front, and they grow towards the middle of the record.
 */
const [sx, sy] = deck.spindle;
const [px, py] = deck.pivot;
const APART = Math.hypot(px - sx, py - sy);
const REACH = deck.reach;
/** From straight ahead to right over the middle of the record. */
const INWARD = Math.atan2(px - sx, py - sy);

/** The arm waits here, in its rest. */
export const PARKED = deck.parked;
/** Where the music starts and where it ends, from the middle of the record. */
export const GROOVE = { from: 1.445, to: 0.64 };

/** How far the arm is turned when the needle is this far from the middle. */
export const swingAt = (radius: number) =>
  INWARD - Math.acos((REACH ** 2 + APART ** 2 - radius ** 2) / (2 * REACH * APART));

/** How far the needle is from the middle of the record. */
export const radiusAt = (swing: number) =>
  Math.sqrt(REACH ** 2 + APART ** 2 - 2 * REACH * APART * Math.cos(INWARD - swing));

export const FIRST = swingAt(GROOVE.from);
export const LAST = swingAt(GROOVE.to);
/** It goes no further than the label. */
export const FURTHEST = swingAt(0.56);

/** Just beside the record, where it waits while one is changed. */
export const ASIDE = swingAt(deck.record + 0.1);

/** The part of the song that has been played, from 0 to 1, and back. */
export const partAt = (swing: number) =>
  (GROOVE.from - radiusAt(swing)) / (GROOVE.from - GROOVE.to);
export const swingFor = (part: number) =>
  swingAt(GROOVE.from + (GROOVE.to - GROOVE.from) * Math.min(Math.max(part, 0), 1));

/** The needle comes down on the record, not beside it. */
export const isOver = (swing: number) => radiusAt(swing) < deck.record - 0.01;

/** Where the needle is on the table, seen from the middle of the player. */
export const needleAt = (swing: number) => ({
  x: px - REACH * Math.sin(swing),
  z: -py + REACH * Math.cos(swing),
});
/** Which way the arm must turn to bring the needle under this point. */
export const swingTo = (x: number, z: number) =>
  Math.min(Math.max(Math.atan2(px - x, z + py), PARKED), FURTHEST);
