import { startSelector, isSeen } from "./measure";
import type { Flight } from "./geometry";

/** Replaces a copied video with the frame the real one is showing. */
const freezeVideo = (video: HTMLVideoElement, copy: HTMLVideoElement) => {
  const rect = video.getBoundingClientRect();
  if (video.readyState < 2 || !rect.width || !isSeen(rect)) return;
  const still = document.createElement("canvas");
  const density = Math.min(window.devicePixelRatio || 1, 2);
  still.width = rect.width * density;
  still.height = rect.height * density;
  still
    .getContext("2d")
    ?.drawImage(video, 0, 0, still.width, still.height);
  const style = getComputedStyle(video);
  still.style.cssText = `display:block;max-width:none;position:${style.position};left:${style.left};top:${style.top};width:${style.width};height:${style.height}`;
  copy.replaceWith(still);
};

/**
 * Copies the old page and lays the copy over the new one, so it can fade away
 * while the new page is already there.
 */
export const makeGhost = (
  main: HTMLElement,
  flight: Flight,
  hideStart: boolean
) => {
  const ghost = document.createElement("div");
  ghost.dataset.ghost = "";
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");

  const rect = main.getBoundingClientRect();
  const paddingTop = parseFloat(getComputedStyle(main).paddingTop) || 0;
  ghost.style.cssText = `position:fixed;z-index:4;pointer-events:none;left:${rect.left}px;top:${rect.top + paddingTop}px;width:${rect.width}px`;

  ghost.append(...[...main.childNodes].map((node) => node.cloneNode(true)));
  const copies = [...ghost.querySelectorAll("video")];
  main
    .querySelectorAll("video")
    .forEach((video, index) => freezeVideo(video, copies[index]));
  ghost.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  // A copied canvas is blank; the still face behind it is not.
  ghost.querySelectorAll("[data-face] canvas").forEach((el) => el.remove());

  if (flight && hideStart) {
    const start = ghost.querySelector<HTMLElement>(startSelector(flight));
    if (start) start.style.visibility = "hidden";
  }
  document.body.append(ghost);
  return ghost;
};
