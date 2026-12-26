/**
 * The cloth of a flag, as a net of small weights held together by threads. It is
 * held by the two corners on the left, and the wind and its own weight do the rest. One unit is
 * the height of the flag; x goes along it, y up and z towards the viewer.
 */
export const LONG = 1.5625;
export const ACROSS = 36;
export const DOWN = 22;
const ROW = ACROSS + 1;
export const POINTS = ROW * (DOWN + 1);

/** The two corners by which it hangs. They never move. */
const isHeld = (k: number) => k === 0 || k === DOWN * ROW;

/** The edge between them has a strong band sewn in, so it only bends a little. */
const BAND = 0.945;

/** So long is one step, in seconds. Longer ones would tear the cloth. */
const STEP = 1 / 120;
const MOST = 6;
const WEIGHT = 2.8;
const WIND = 6;
/** How hard the wind pushes on the face of the cloth, and how much it drags along it. */
const PUSH = 9;
const DRAG = 3;
/** How often the threads are pulled back to their length in every step. */
const PULLS = 13;
const TURN = Math.PI * 2;

/**
 * For each thread: where its two ends are in the list, how long it is, how firm,
 * and how much of a pull goes to its first end.
 */
const threads = (() => {
  const all: number[] = [];
  const [wide, high] = [LONG / ACROSS, 1 / DOWN];
  const tie = (i: number, j: number, right: number, down: number) => {
    if (i + right > ACROSS || i + right < 0 || j + down > DOWN) return;
    // Slanted threads give a little: that is how cloth folds.
    const firm = right && down ? 0.35 : 1;
    const [one, two] = [j * ROW + i, (j + down) * ROW + i + right];
    const first = isHeld(one) ? 0 : isHeld(two) ? 1 : 0.5;
    all.push(one * 3, two * 3, Math.hypot(right * wide, down * high), firm, first);
  };
  for (let i = 0; i <= ACROSS; i++)
    for (let j = 0; j <= DOWN; j++) {
      tie(i, j, 1, 0);
      tie(i, j, 0, 1);
      tie(i, j, 1, 1);
      tie(i, j, -1, 1);
    }
  return new Float64Array(all);
})();

export class Cloth {
  readonly at = new Float32Array(POINTS * 3);
  readonly normals = new Float32Array(POINTS * 3);
  private readonly was: Float32Array;
  private time = 0;
  private rest = 0;
  /** The wind that comes from moving the flag itself. */
  private own = { x: 0, y: 0 };

  constructor() {
    for (let k = 0; k < POINTS; k++) {
      const [i, j] = [k % ROW, Math.floor(k / ROW)];
      // Never quite flat, or the wind would find nothing to push on.
      const z = 0.05 * (i / ACROSS) * Math.sin((i / ACROSS) * TURN * 1.3 + j * 0.05);
      this.at.set([(i / ACROSS) * LONG, 0.5 - j / DOWN, z], k * 3);
    }
    this.was = this.at.slice();
    this.turnNormals();
  }

  /** The flag is moved, in its own heights in a second. It never blows back over its edge. */
  carry(x: number, y: number) {
    const most = (value: number, end: number) => Math.min(Math.max(value, -end), end);
    this.own = { x: most(-x * 0.5, WIND * 0.6), y: most(-y * 0.5, WIND * 0.6) };
  }

  step(seconds: number) {
    this.rest += seconds;
    for (let i = 0; i < MOST && this.rest >= STEP; i++) {
      this.rest -= STEP;
      this.move();
    }
    // After a pause it goes on from where it was.
    if (this.rest >= STEP) this.rest = 0;
    this.turnNormals();
  }

  private move() {
    const { at, was, normals, own } = this;
    this.time += STEP;
    const t = this.time;
    const gust = 1 + 0.16 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.3 + 1);
    for (let k = 0; k < POINTS; k++) {
      if (isHeld(k)) continue;
      const a = k * 3;
      const b = a + 1;
      const c = a + 2;
      const x = at[a];
      const y = at[b];
      const z = at[c];
      const vx = (x - was[a]) / STEP;
      const vy = (y - was[b]) / STEP;
      const vz = (z - was[c]) / STEP;
      // Whirls that travel along with the wind, each at a slant of its own.
      const whirl =
        0.46 * Math.sin(TURN * (0.98 * x - 1.35 * t) + 1.7 * y) +
        0.3 * Math.sin(TURN * (1.75 * x - 2.3 * t) - 2.4 * y + 1) +
        0.08 * Math.sin(TURN * (0.4 * x - 0.47 * t) + 4 * y + 2);
      const wx = WIND * gust + own.x - vx;
      const wy = own.y + 0.5 * Math.sin(t * 1.7 + x * 2) - vy;
      const wz = WIND * gust * whirl - vz;
      const push = PUSH * (normals[a] * wx + normals[b] * wy + normals[c] * wz);
      was[a] = x;
      was[b] = y;
      was[c] = z;
      at[a] = x + (vx + (normals[a] * push + DRAG * wx) * STEP) * STEP;
      at[b] = y + (vy + (normals[b] * push + DRAG * wy - WEIGHT) * STEP) * STEP;
      at[c] = z + (vz + (normals[c] * push + DRAG * 0.3 * wz) * STEP) * STEP;
    }
    for (let pull = 0; pull < PULLS; pull++) this.pull();
  }

  private pull() {
    const { at } = this;
    for (let n = 0; n < threads.length; n += 5) {
      const a = threads[n];
      const b = threads[n + 1];
      const x = at[b] - at[a];
      const y = at[b + 1] - at[a + 1];
      const z = at[b + 2] - at[a + 2];
      const part = (1 - threads[n + 2] / (Math.sqrt(x * x + y * y + z * z) || 1e-6)) * threads[n + 3];
      const mine = part * threads[n + 4];
      const theirs = part - mine;
      at[a] += x * mine;
      at[a + 1] += y * mine;
      at[a + 2] += z * mine;
      at[b] -= x * theirs;
      at[b + 1] -= y * theirs;
      at[b + 2] -= z * theirs;
    }
    for (let j = 1; j < DOWN; j++) {
      at[j * ROW * 3] *= BAND;
      at[j * ROW * 3 + 2] *= BAND;
    }
  }

  /** Which way the cloth faces at every point. */
  private turnNormals() {
    const { at, normals } = this;
    for (let k = 0; k < POINTS; k++) {
      const i = k % ROW;
      const l = (i > 0 ? k - 1 : k) * 3;
      const r = (i < ACROSS ? k + 1 : k) * 3;
      const u = (k >= ROW ? k - ROW : k) * 3;
      const d = (k < POINTS - ROW ? k + ROW : k) * 3;
      const ax = at[r] - at[l];
      const ay = at[r + 1] - at[l + 1];
      const az = at[r + 2] - at[l + 2];
      const bx = at[u] - at[d];
      const by = at[u + 1] - at[d + 1];
      const bz = at[u + 2] - at[d + 2];
      const x = ay * bz - az * by;
      const y = az * bx - ax * bz;
      const z = ax * by - ay * bx;
      const long = Math.sqrt(x * x + y * y + z * z) || 1;
      normals[k * 3] = x / long;
      normals[k * 3 + 1] = y / long;
      normals[k * 3 + 2] = z / long;
    }
  }
}
