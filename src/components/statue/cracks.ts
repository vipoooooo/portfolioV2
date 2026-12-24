export interface Point {
  x: number;
  y: number;
  z: number;
}

/**
 * Piece, piece, area in square metres, the middle of where they meet, and how
 * firmly they hold: less along the edges of a larger shard than inside it.
 */
export type Join = [number, number, number, number, number, number, number];

/** How the statue comes apart. Worked out when the model was made. */
export interface Blueprint {
  pieces: {
    /** Volume in cubic metres. */
    v: number;
    /** x, y, z of each corner of its outline, one after the other. */
    h: number[];
  }[];
  bonds: Join[];
}

/**
 * Energy it takes to part one square metre, in joules. Higher than for a clean
 * crack in plaster, because most of a blow goes into crushing and dust.
 */
export const TOUGHNESS = 230;
/** A blow is felt this far around it, in metres. */
const REACH = 0.05;
/** Cracks that run on through the lump: how thick, how far, how strong. */
const CRACK = { width: 0.02, reach: 0.22, share: 0.5 };
/** One such crack for every so many joules. */
const CRACK_PER = 14;

/** A blow knocks out a chunk of about this size, if it has the energy. */
const CHUNK = { least: 0.055, most: 0.13, budget: 0.5 };
/** Mending fills a join with gold once it is worn this far, or broken. */
const GILD_FROM = 0.75;
/** What is left mostly turns into dust; this much of it runs on as cracks. */
const RUNS_ON = 0.45;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const cross = (a: Point, b: Point): Point => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

const unit = ({ x, y, z }: Point): Point => {
  const size = Math.hypot(x, y, z) || 1;
  return { x: x / size, y: y / size, z: z / size };
};

/** Which pieces still hold on to each other, and how worn each join is. */
export class Cracks {
  private readonly joins: Join[];
  private readonly joinsOf: number[][];
  /** Energy that went into each join so far. */
  private readonly spent: Float64Array;
  private readonly middles: Point[];
  /** Which joins were mended with gold: 1 or 0 each. */
  readonly gold: Uint8Array<ArrayBufferLike>;

  constructor(count: number, joins: Join[], gold: Uint8Array = new Uint8Array(joins.length)) {
    this.joins = joins;
    this.gold = gold;
    this.spent = new Float64Array(joins.length);
    this.joinsOf = Array.from({ length: count }, () => []);
    joins.forEach(([a, b], i) => {
      this.joinsOf[a].push(i);
      this.joinsOf[b].push(i);
    });
    this.middles = this.joinsOf.map((around) => {
      const sum = { x: 0, y: 0, z: 0 };
      for (const join of around) {
        sum.x += joins[join][3] / around.length;
        sum.y += joins[join][4] / around.length;
        sum.z += joins[join][5] / around.length;
      }
      return sum;
    });
  }

  private need(join: number) {
    return this.joins[join][2] * this.joins[join][6] * TOUGHNESS;
  }

  private holds(join: number) {
    return this.spent[join] < this.need(join) - 1e-9;
  }

  /**
   * The joins to break to free the largest chunk around a point that the
   * energy can pay for. Grows along what holds firmly, so that it stops at
   * the weak joins.
   */
  private chunkAt(lump: number[], point: Point, energy: number, size: number) {
    const inside = new Set(lump);
    const first = lump.reduce((best, piece) =>
      distance(this.middles[piece], point) < distance(this.middles[best], point) ? piece : best
    );
    const chunk = new Set([first]);
    let cut: number[] = [];
    for (;;) {
      const edge: number[] = [];
      const pulls = new Map<number, number>();
      for (const piece of chunk) {
        for (const join of this.joinsOf[piece]) {
          const [a, b] = this.joins[join];
          const next = a === piece ? b : a;
          if (!this.holds(join) || chunk.has(next) || !inside.has(next)) continue;
          edge.push(join);
          const left = this.need(join) - this.spent[join];
          pulls.set(next, (pulls.get(next) ?? 0) + left);
        }
      }
      const cost = edge.reduce((sum, join) => sum + this.need(join) - this.spent[join], 0);
      if (cost <= energy) cut = edge;
      const near = [...pulls].filter(
        ([piece]) => distance(this.middles[piece], point) < size
      );
      if (!near.length || chunk.size > lump.length / 2) return cut;
      chunk.add(near.reduce((best, next) => (next[1] > best[1] ? next : best))[0]);
    }
  }

  /**
   * Spends the energy of a blow on one lump. The point is measured in the
   * whole statue, wherever the lump is now.
   */
  hit(lump: number[], point: Point, energy: number, random = Math.random) {
    const inside = new Set(lump);
    const joins = [...new Set(lump.flatMap((piece) => this.joinsOf[piece]))].filter(
      (join) =>
        this.holds(join) &&
        inside.has(this.joins[join][0]) &&
        inside.has(this.joins[join][1])
    );
    if (!joins.length || energy <= 0) return { spent: 0, broke: false };

    let knocked = 0;
    const size = CHUNK.least + (CHUNK.most - CHUNK.least) * random();
    const cut = this.chunkAt(lump, point, energy * CHUNK.budget, size);
    for (const join of cut) {
      knocked += this.need(join) - this.spent[join];
      this.spent[join] = this.need(join);
    }

    const middles = joins.map((join) => {
      const [, , , x, y, z] = this.joins[join];
      return { x, y, z };
    });
    // Cracks run from the blow towards the middle of the lump, at any angle.
    const centre = middles.reduce(
      (sum, { x, y, z }) => ({
        x: sum.x + x / middles.length,
        y: sum.y + y / middles.length,
        z: sum.z + z / middles.length,
      }),
      { x: 0, y: 0, z: 0 }
    );
    const inward = unit({
      x: centre.x - point.x,
      y: centre.y - point.y,
      z: centre.z - point.z,
    });
    const side = unit(
      cross(inward, Math.abs(inward.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 })
    );
    const other = cross(inward, side);
    const cracks = Array.from({ length: Math.floor(energy / CRACK_PER) }, () => {
      const angle = random() * Math.PI;
      return {
        x: side.x * Math.cos(angle) + other.x * Math.sin(angle),
        y: side.y * Math.cos(angle) + other.y * Math.sin(angle),
        z: side.z * Math.cos(angle) + other.z * Math.sin(angle),
      };
    });

    const shares = joins.map((join, i) => {
      const middle = middles[i];
      const away = distance(middle, point);
      let felt = Math.exp(-away / REACH);
      for (const { x, y, z } of cracks) {
        const off = Math.abs(
          (middle.x - point.x) * x + (middle.y - point.y) * y + (middle.z - point.z) * z
        );
        felt +=
          CRACK.share * Math.exp(-((off / CRACK.width) ** 2)) * Math.exp(-away / CRACK.reach);
      }
      // Cracks take the easiest way.
      return (felt ** 1.5 * this.joins[join][2]) / this.joins[join][6];
    });

    // What a join has too much of runs on into the ones that still hold.
    const running = (energy - knocked) * RUNS_ON;
    let left = running;
    let broke = cut.length > 0;
    for (let round = 0; round < 12 && left > 1e-6; round++) {
      const open = joins.map((_, i) => i).filter((i) => this.holds(joins[i]));
      const total = open.reduce((sum, i) => sum + shares[i], 0);
      if (!total) break;
      const pot = left;
      for (const i of open) {
        const join = joins[i];
        const given = Math.min(
          (pot * shares[i]) / total,
          this.need(join) - this.spent[join]
        );
        this.spent[join] += given;
        left -= given;
        if (!this.holds(join)) broke = true;
      }
    }
    return { spent: knocked + running - Math.max(left, 0), broke };
  }

  /** Sorts pieces into lumps that still hold together. */
  lumps(pieces: number[]): number[][] {
    const waiting = new Set(pieces);
    const lumps: number[][] = [];
    for (const first of pieces) {
      if (!waiting.delete(first)) continue;
      const lump = [first];
      for (const piece of lump) {
        for (const join of this.joinsOf[piece]) {
          if (!this.holds(join)) continue;
          const [a, b] = this.joins[join];
          const next = a === piece ? b : a;
          if (waiting.delete(next)) lump.push(next);
        }
      }
      lumps.push(lump);
    }
    return lumps;
  }

  /** How cracked a piece is around its edges, from 0 to 1. */
  wear(piece: number) {
    return Math.max(
      0,
      ...this.joinsOf[piece].map((join) => Math.min(this.spent[join] / this.need(join), 1))
    );
  }

  /** The joins that ran between a piece and others, broken or not. */
  around(piece: number) {
    return this.joinsOf[piece].map((join) => this.joins[join]);
  }

  /** Joins two lumps again. Where they broke, there is gold now. */
  join(one: number[], two: number[]) {
    const others = new Set(two);
    for (const piece of one)
      for (const join of this.joinsOf[piece]) {
        const [a, b] = this.joins[join];
        if (!others.has(a === piece ? b : a)) continue;
        if (this.spent[join] >= this.need(join) * GILD_FROM) this.gold[join] = 1;
        this.spent[join] = 0;
      }
  }

  /** Makes everything whole. The cracks stay, filled with gold. */
  mend() {
    this.joins.forEach((_, join) => {
      if (this.spent[join] >= this.need(join) * GILD_FROM) this.gold[join] = 1;
    });
    this.spent.fill(0);
  }
}
