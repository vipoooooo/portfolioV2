/** One draggable piece: how far it is from its own place, and how it moves. */
export interface Piece {
  x: number;
  y: number;
  scale: number;
  vx: number;
  vy: number;
  vScale: number;
  held: boolean;
  /** Seconds to wait before moving. */
  wait: number;
}

const HOME = { stiffness: 120, damping: 13 };
const GRIP = { stiffness: 260, damping: 20 };
const HELD_SCALE = 1.08;
const MAX_STEP = 0.032;

export const restingPiece = (): Piece => ({
  x: 0,
  y: 0,
  scale: 1,
  vx: 0,
  vy: 0,
  vScale: 0,
  held: false,
  wait: 0,
});

/** Moves a piece one frame on. Returns whether it is still moving. */
export const stepPiece = (piece: Piece, seconds: number): boolean => {
  const dt = Math.min(seconds, MAX_STEP);
  if (piece.wait > 0) {
    piece.wait -= dt;
    return true;
  }

  const goal = piece.held ? HELD_SCALE : 1;
  piece.vScale +=
    ((goal - piece.scale) * GRIP.stiffness - piece.vScale * GRIP.damping) * dt;
  piece.scale += piece.vScale * dt;
  if (piece.held) return true;

  piece.vx += (-piece.x * HOME.stiffness - piece.vx * HOME.damping) * dt;
  piece.vy += (-piece.y * HOME.stiffness - piece.vy * HOME.damping) * dt;
  piece.x += piece.vx * dt;
  piece.y += piece.vy * dt;

  const moving =
    Math.abs(piece.x) + Math.abs(piece.y) > 0.1 ||
    Math.abs(piece.vx) + Math.abs(piece.vy) > 1 ||
    Math.abs(goal - piece.scale) + Math.abs(piece.vScale) > 0.002;
  if (!moving) Object.assign(piece, restingPiece());
  return moving;
};
