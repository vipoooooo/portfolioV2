/*
 * While the scripts are still coming, a cord is let down from above. index.html
 * draws it, so that it is there before any script is: see cord.css.
 */

/** The page is here, so there is nothing to wait for. */
export const dropCord = () => document.getElementById("cord")?.remove();
