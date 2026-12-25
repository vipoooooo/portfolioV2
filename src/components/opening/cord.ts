import { partOf, watchFiles } from "../shared/files";
import { FILES } from "../badge/downloads";

/*
 * While the page and the card are still coming, the cord of the card is let down
 * from above: the longer it is, the more has come. index.html draws it, so that it
 * is there before any script is.
 */
/** So much of it hangs there already when the scripts arrive. */
const FROM = 0.15;
/** The rest of the way is reading the files, and setting up the picture. */
const TO = 0.92;

let taken = false;
const find = () => document.getElementById("cord");

/** Takes it over for the card, which will hang at `place`. */
export const takeCord = (place: Element | null) => {
  const cord = find();
  taken = true;
  if (!cord) return { drop: () => {}, letGo: () => {} };
  const box = place?.getBoundingClientRect();
  if (box?.width) cord.style.left = `${box.left + box.width / 2}px`;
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
