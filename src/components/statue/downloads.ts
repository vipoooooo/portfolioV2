import { NARROW } from "../../theme/tokens";

/** How the statue comes apart. */
export const PIECES = "statue-pieces.json";

/** Phones get a lighter one, a third of the size: see tools/statue. */
export const modelFor = (width: number) => (width <= NARROW ? "statue-small.glb" : "statue.glb");
