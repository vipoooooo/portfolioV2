import type { Join } from "./cracks";

export interface Surface {
  count: number;
  /** x, y, z of each vertex. Pieces that meet share exactly the same ones. */
  places: ArrayLike<number>;
  /** Which piece each vertex belongs to. */
  pieces: ArrayLike<number>;
  /** Whether it lies on a broken face, which cannot be seen while whole. */
  inside: ArrayLike<boolean | number>;
}

/** The joins that lie closest to each vertex: usually one, more in a corner. */
export type Seams = (readonly number[])[];

/** Finds out along which joins each part of the surface would crack. */
export const findSeams = (surface: Surface, joins: Join[]): Seams => {
  const { count, places, pieces, inside } = surface;
  const joinOf = new Map<string, number>();
  joins.forEach(([a, b], join) => {
    joinOf.set(`${a}-${b}`, join);
    joinOf.set(`${b}-${a}`, join);
  });
  const meeting = new Map<string, Set<number>>();
  const spot = (i: number) =>
    `${places[i * 3]},${places[i * 3 + 1]},${places[i * 3 + 2]}`;
  for (let i = 0; i < count; i++) {
    const here = meeting.get(spot(i));
    if (here) here.add(pieces[i]);
    else meeting.set(spot(i), new Set([pieces[i]]));
  }

  const seams: Seams = Array.from({ length: count }, () => []);
  const edges = new Map<number, number[]>();
  const rest: number[] = [];
  for (let i = 0; i < count; i++) {
    if (inside[i]) continue;
    const found = [...meeting.get(spot(i))!]
      .map((other) => joinOf.get(`${pieces[i]}-${other}`))
      .filter((join) => join !== undefined);
    if (!found.length) {
      rest.push(i);
      continue;
    }
    seams[i] = found;
    const edge = edges.get(pieces[i]);
    if (edge) edge.push(i);
    else edges.set(pieces[i], [i]);
  }
  // Away from the edge, it goes by the closest part of that edge.
  for (const i of rest) {
    let least = Infinity;
    for (const edge of edges.get(pieces[i]) ?? []) {
      const x = places[edge * 3] - places[i * 3];
      const y = places[edge * 3 + 1] - places[i * 3 + 1];
      const z = places[edge * 3 + 2] - places[i * 3 + 2];
      const away = x * x + y * y + z * z;
      if (away >= least) continue;
      least = away;
      seams[i] = seams[edge];
    }
  }
  return seams;
};

/** Writes two numbers a vertex: gold that was there before, and new gold. */
export const gild = (
  seams: Seams,
  gold: Uint8Array,
  before: Uint8Array,
  into: Uint8Array
) => {
  seams.forEach((joins, i) => {
    const old = joins.some((join) => before[join]);
    into[i * 2] = old ? 255 : 0;
    into[i * 2 + 1] = !old && joins.some((join) => gold[join]) ? 255 : 0;
  });
};
