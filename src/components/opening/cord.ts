import { partOf, watchFiles } from "../shared/files";
import { FILES } from "../badge/downloads";
import { whenOpen } from "./curtain";

/*
 * While the page is still coming, the cord of the card is let down from above.
 * index.html draws it, so that it is there before any script is. If the page is
 * here first, the cord is let down where the card will be, below the words: the
 * longer it is, the more has come.
 */
/** So much of it hangs there already when the scripts arrive. */
const FROM = 0.15;
/** The rest of the way is reading the files, and setting up the picture. */
const TO = 0.92;

let taken = false;
const find = () => document.getElementById("cord");

/** The cord is this long then, as a part of the room for the card. */
const LONG = 0.5;

/** Takes it over for the card, which will hang at `place`. */
export const takeCord = (place: Element | null) => {
  const cord = find();
  taken = true;
  if (!cord) return { drop: () => {}, letGo: () => {} };
  // On a fast connection the card is here before the page opens, and nobody sees a cord.
  cord.dataset.away = "";
  whenOpen(() => {
    const box = place?.getBoundingClientRect();
    if (box?.width) {
      cord.style.left = `${box.left + box.width / 2}px`;
      cord.style.top = `${box.top + window.scrollY}px`;
      cord.style.setProperty("--long", `${box.height * LONG}px`);
    }
    delete cord.dataset.away;
  });
  let most = 0;
  const show = () => {
    most = Math.max(most, partOf(FILES));
    const part = FROM + (TO - FROM) * most;
    cord.dataset.moving = "";
    cord.style.setProperty("--part", part.toFixed(3));
    cord.setAttribute("aria-valuenow", String(Math.round(part * 100)));
    const percent = cord.querySelector("span");
    if (percent) percent.textContent = `${Math.round(part * 100)}%`;
  };
  const stop = watchFiles(show);
  show();
  const letGo = () => {
    stop();
    taken = false;
  };
  return {
    /** The card comes instead: the cord is pulled up again. */
    drop: () => {
      letGo();
      cord.dataset.gone = "";
      setTimeout(() => cord.remove(), 400);
    },
    letGo,
  };
};

/** The page is here, and there is no card on it to wait for. */
export const dropSpareCord = () => {
  if (!taken) find()?.remove();
};
