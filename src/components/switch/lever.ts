export const PICTURE = "/site/light-switch.webp";

/** What a hand can do with the switch. */
export interface Lever {
  press: () => void;
  flip: () => void;
}

let lever: Lever | null = null;

/** The switch on the page, for the opening, which turns it like a hand would. */
export const theLever = () => lever;

/** Called by the switch when it is there. Returns a way to take it away. */
export const offerLever = (mine: Lever) => {
  lever = mine;
  return () => {
    if (lever === mine) lever = null;
  };
};
