/** Up to this width, in pixels, the controls take two rows. */
export const NARROW = 500;

/** The strip at the bottom that is kept free for the controls, in pixels. */
export const controlsHeight = (width: number) => (width <= NARROW ? 128 : 76);
