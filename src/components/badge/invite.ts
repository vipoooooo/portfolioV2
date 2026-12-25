import { holdOthers } from "../shared/whenNear";

/** The card is in the hand so long after it was taken, in milliseconds. */
export const COMES = 1400;
/** On a slow connection the other things on Play wait no longer than this. */
const PATIENCE = 6000;

/**
 * From the first screen to the card on Play: whoever says there that they want
 * a card of their own finds it ready to write on. It is loaded before its
 * neighbours, which would hold it up in the air.
 */
let asked = false;
let arrive = () => {};
const listeners = new Set<() => void>();

export const invite = () => {
  asked = true;
  holdOthers(new Promise<void>((done) => {
    arrive = done;
    setTimeout(done, PATIENCE);
  }));
  for (const listen of [...listeners]) listen();
};

/** Whether someone was sent here to make a card. It only counts once. */
export const takeInvite = () => {
  const was = asked;
  asked = false;
  if (was) setTimeout(arrive, COMES);
  return was;
};

export const onInvite = (listen: () => void) => {
  listeners.add(listen);
  return () => {
    listeners.delete(listen);
  };
};
