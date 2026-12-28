import { farFrom, reach } from "./reach";

/** A piece that takes up memory. */
interface Kept {
  section: Element;
  /** Someone is in the middle of something with it. */
  busy: () => boolean;
  /** Puts it away. It comes back when someone is near again. */
  away: () => void;
}

const all = new Set<Kept>();

/** From now on the piece counts. Returns a way to forget it. */
export const keep = (piece: Kept) => {
  all.add(piece);
  return () => void all.delete(piece);
};

/**
 * Puts pieces away when there are too many, for `more` that come. The farthest
 * goes first, and what is close stays, or it would come back at once.
 */
export const makeRoom = (more = 0) => {
  const { far, most } = reach();
  let over = all.size + more - most;
  if (over <= 0) return;
  const farthest = [...all].map((piece) => ({ piece, away: farFrom(piece.section) })).sort((a, b) => b.away - a.away);
  for (const { piece, away } of farthest) {
    if (over <= 0 || away <= far) return;
    if (piece.busy()) continue;
    piece.away();
    over -= 1;
  }
};
