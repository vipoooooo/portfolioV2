import { ease } from "../../theme/tokens";
import { insetBetween } from "./geometry";
import { glowOf, isSeen, wholePicture, type FlightStart } from "./measure";

export const FLIGHT_MS = 620;
const LEAVE_MS = 160;
const ENTER_MS = 320;

/** A spring that settles without overshooting. */
const SPRING =
  "linear(0.0000,0.0241,0.0828,0.1603,0.2460,0.3331,0.4171,0.4954,0.5667,0.6304,0.6866,0.7356,0.7779,0.8142,0.8451,0.8713,0.8933,0.9118,0.9273,0.9403,0.9510,0.9599,0.9673,0.9733,0.9784,0.9825,0.9858,0.9886,0.9909,0.9927,0.9942,0.9955,0.9965,0.9973,0.9980,0.9985,0.9989,0.9993,0.9996,0.9998,1.0000)";

interface FlightInput {
  ghost: HTMLElement;
  main: HTMLElement;
  /** Where the picture lands on the new page. */
  box: HTMLElement | null;
  from: FlightStart | null;
  /** Fade in the rail's links, because they changed too. */
  fadeRail: boolean;
}

/**
 * The page change. The picture that was clicked is the one that lands on the
 * next page: the same element, moved, never cross-faded.
 */
export const runFlight = ({
  ghost,
  main,
  box,
  from,
  fadeRail,
}: FlightInput) => {
  const animations: Animation[] = [];
  const run = (
    element: Element,
    frames: PropertyIndexedKeyframes,
    options: KeyframeAnimationOptions
  ) => {
    animations.push(
      element.animate(frames, {
        fill: "both",
        easing: ease.outCubic,
        ...options,
      })
    );
  };

  let restore = () => {};
  const media = box?.querySelector<HTMLElement>("[data-media]");
  const landing = box?.getBoundingClientRect();
  const lands = Boolean(from && media && landing && isSeen(landing));

  if (box && from && media && landing && lands) {
    const { borderRadius } = getComputedStyle(box);
    const css = media.style.cssText;
    const end = wholePicture(media);
    const inset = insetBetween(from.box, landing);
    const [top, right, bottom, left] = inset;

    // The box is clipped to the old shape, and grows or shrinks to its own.
    box.dataset.flying = "";
    box.style.setProperty(
      "--room",
      inset.map((side) => `${Math.min(0, side)}px`).join(" ")
    );
    if (media instanceof HTMLImageElement) {
      media.style.cssText = `position:absolute;object-fit:fill;max-width:none;left:${end.x - landing.x}px;top:${end.y - landing.y}px;width:${end.width}px;height:${end.height}px`;
    }
    const flight = { duration: FLIGHT_MS, easing: SPRING };
    run(
      box,
      {
        clipPath: [
          `inset(${top}px ${right}px ${bottom}px ${left}px round ${borderRadius})`,
          `inset(0px 0px 0px 0px round ${borderRadius})`,
        ],
      },
      flight
    );
    // The light behind the picture keeps filling the shape as it changes.
    const wide = from.box.width / (landing.width || 1);
    const high = from.box.height / (landing.height || 1);
    run(
      box,
      {
        transform: [
          `translate(${left}px, ${top}px) scale(${wide}, ${high})`,
          "none",
        ],
        transformOrigin: ["0 0", "0 0"],
        opacity: [from.glow, glowOf(box)],
      },
      { ...flight, pseudoElement: "::after" }
    );
    const light = getComputedStyle(media).filter;
    if (from.light && from.light !== light) {
      run(media, { filter: [from.light, light] }, { duration: FLIGHT_MS });
    }
    if (from.picture) {
      const dx = from.picture.x - end.x;
      const dy = from.picture.y - end.y;
      const scale = from.picture.width / (end.width || 1);
      media.style.transformOrigin = "0 0";
      run(
        media,
        {
          transform: [
            `translate(${dx}px, ${dy}px) scale(${scale})`,
            "translate(0px, 0px) scale(1)",
          ],
        },
        flight
      );
    } else {
      const dy = top + (from.box.height - landing.height) / 2;
      run(
        media,
        {
          transform: [`translate(0px, ${dy}px)`, "translate(0px, 0px)"],
          opacity: [0, 1],
        },
        flight
      );
    }

    const holders = from.loose.map(({ copy, rect }) => {
      const isBar = from.kind === "next";
      const holder = document.createElement("div");
      holder.setAttribute("aria-hidden", "true");
      holder.style.cssText = `position:absolute;pointer-events:none;left:${rect.x - landing.x}px;top:${rect.y - landing.y}px;width:${rect.width}px;height:${rect.height}px`;
      copy.style.cssText += `;position:static;scale:1;translate:none;transform:none;opacity:1;transition:none${isBar ? ";background:none;margin:0" : ""}`;
      [...copy.attributes]
        .filter(({ name }) => name.startsWith("data-flight") || name === "href")
        .forEach(({ name }) => copy.removeAttribute(name));
      holder.append(copy);
      box.append(holder);
      run(
        holder,
        { opacity: [1, 0], transform: ["none", isBar ? "none" : "scale(0.8)"] },
        { duration: LEAVE_MS }
      );
      return holder;
    });

    restore = () => {
      delete box.dataset.flying;
      box.style.removeProperty("--room");
      media.style.cssText = css;
      holders.forEach((holder) => holder.remove());
    };
  }

  // The old page leaves quickly; the new one settles in around the picture.
  run(ghost, { opacity: [1, 0] }, { duration: LEAVE_MS });

  const tile = lands ? box?.closest("a") : null;
  const all = (selector: string) => [...main.querySelectorAll(selector)];
  const parts = tile
    ? [
        ...all("[data-intro]"),
        ...all("[data-tile]").filter((other) => other !== tile),
        ...all("[data-current-job]"),
        ...[...tile.children].filter((child) => child !== box),
      ]
    : main.querySelector("[data-case]")
      ? all("[data-case] > *")
      : main.querySelector("[data-part]")
        ? all("[data-part] > *")
        : [...main.children];
  parts
    .filter((part) => !(lands && part === box))
    .filter((part) => isSeen(part.getBoundingClientRect()))
    .forEach((part, index) =>
      run(
        part,
        tile
          ? { opacity: [0, 1] }
          : { opacity: [0, 1], transform: ["translateY(14px)", "none"] },
        {
          duration: ENTER_MS,
          delay: (lands ? 120 : 60) + Math.min(index, 5) * 35,
        }
      )
    );
  if (fadeRail) {
    document
      .querySelectorAll("aside nav a, aside nav button")
      .forEach((link) => run(link, { opacity: [0, 1] }, { duration: 200 }));
  }

  document.body.dataset.moving = "";
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    animations.forEach((animation) => animation.cancel());
    restore();
    ghost.remove();
    delete document.body.dataset.moving;
  };
  // Cancelled animations reject; whoever cancelled them has already tidied up.
  Promise.all(animations.map((animation) => animation.finished)).then(
    end,
    () => {}
  );
  return { end };
};
