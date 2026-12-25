import { bring } from "./files";

/** The physics engine itself. The build makes its script ask for it here: see tools/vite/playFiles.ts. */
export const engineBytes = () => bring("engine.wasm");
