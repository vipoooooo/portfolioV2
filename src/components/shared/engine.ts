import RAPIER from "@dimforge/rapier3d-compat";

let starting: Promise<unknown> | null = null;

/**
 * The physics engine, for every piece that needs it. It must only be started
 * once: a second start while the first is on its way takes its memory away, and
 * whatever moved until then stops for good.
 */
export const startEngine = async () => {
  starting ??= RAPIER.init();
  try {
    await starting;
  } catch (error) {
    // Whoever asks next may have more luck.
    starting = null;
    throw error;
  }
  return RAPIER;
};
