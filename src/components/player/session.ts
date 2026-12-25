import React from "react";
import { records } from "../../data/records.data";
import { loadLetters } from "../shared/letters";
import type { Pointed, startScene, Status } from "./scene";

const VOLUME = 0.8;
/** How long a name stays after a tap, in milliseconds. */
const TAPPED = 2200;
const OFF: Status = { record: null, on: false, speed: 33, failed: false, browsing: null };

/** Room for the wall with its words above, and a button below, in pixels. */
const spare = (width: number) => ({
  above: width <= 620 ? width * 0.17 + 94 : Math.min(width * 0.138, 156),
  below: 78,
});

interface Session {
  /** The player exists. */
  ready: boolean;
  /** It is on screen, or silent: the bar with the song is not needed. */
  shown: boolean;
  /** The small-screen bar shows the song, and not only its disc. */
  expanded: boolean;
  status: Status;
  pointed: Pointed | null;
  volume: number;
}
const FRESH: Session = { ready: false, shown: false, expanded: false, status: OFF, pointed: null, volume: VOLUME };

/*
 * The one record player of the site. It lives outside the page, so that the
 * music goes on while someone looks at other pages.
 */
let session = FRESH;
let canvas: HTMLCanvasElement | null = null;
let scene: ReturnType<typeof startScene> | null = null;
let stopSound = () => {};
let tapTimer: ReturnType<typeof setTimeout> | undefined;
/** Goes up when a start that is still loading is no longer wanted. */
let turn = 0;

const listeners = new Set<() => void>();
const change = (next: Partial<Session>) => {
  session = { ...session, ...next };
  listeners.forEach((tell) => tell());
};
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
export const useSession = () => React.useSyncExternalStore(subscribe, () => session);

export const expandBar = (expanded: boolean) => {
  if (session.expanded !== expanded) change({ expanded });
};

const makeCanvas = () => {
  const made = document.createElement("canvas");
  made.setAttribute("role", "img");
  made.setAttribute("aria-label", `A record player, and a crate with ${records.length} records`);
  made.addEventListener("pointerup", (event) => {
    clearTimeout(tapTimer);
    // A finger does not hover, so the name goes away by itself.
    if (event.pointerType !== "mouse")
      tapTimer = setTimeout(() => change({ pointed: null }), TAPPED);
  });
  return made;
};

/** Clears everything away. */
export const endSession = () => {
  turn++;
  clearTimeout(tapTimer);
  scene?.stop();
  stopSound();
  canvas?.remove();
  scene = canvas = null;
  stopSound = () => {};
  change(FRESH);
};

export const isAlive = () => scene !== null;

export const loadPlayer = () => Promise.all([import("./scene"), import("./model"), import("./sound")]);

/**
 * Puts the player into the page, and makes it if there is none yet. `first`
 * resolves with its first picture. Nothing comes back when the page has gone.
 */
export const showPlayer = async (host: HTMLElement): Promise<{ first: Promise<void> } | null> => {
  if (scene && canvas) {
    host.append(canvas);
    change({ shown: true, expanded: false });
    return { first: scene.shown };
  }
  const mine = ++turn;
  const [{ startScene }, { loadFiles }, { makeSound }] = await loadPlayer();
  // The lettering on the player is drawn with the site's own typefaces.
  const [files] = await Promise.all([loadFiles(), loadLetters('500 24px "Funnel Display"')]);
  if (mine !== turn) return null;
  canvas = makeCanvas();
  host.append(canvas);
  const sound = makeSound((seconds) => scene?.hearAt(seconds), VOLUME);
  stopSound = sound.stop;
  try {
    scene = startScene({
      canvas, files, records, sound, spare,
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      volume: VOLUME,
      onStatus: (status) => change({ status }),
      onPoint: (pointed) => change({ pointed }),
      onVolume: (volume) => change({ volume }),
    });
  } catch (error) {
    endSession();
    throw error;
  }
  change({ ready: true, shown: true });
  return { first: scene.shown };
};

/** The player scrolls in or out of view. While it plays, the bar takes over. */
export const seePlayer = (seen: boolean) => {
  if (!scene || seen === session.shown || (!seen && !session.status.on)) return;
  change(seen ? { shown: true, expanded: false } : { shown: false });
};

/** The page goes. The music stays, if there is any. */
export const hidePlayer = () => {
  if (!scene || !session.status.on) {
    endSession();
    return;
  }
  scene.leaveRow();
  canvas?.remove();
  change({ shown: false, pointed: null });
};

export const controls = {
  toggle: () => scene?.toggle(),
  choose: (record: number) => scene?.choose(record),
  skip: (by: 1 | -1) => scene?.skip(by),
  browse: (record?: number) => scene?.browse(record),
  look: (place: number) => scene?.look(place),
  leaveRow: (pick?: number) => scene?.leaveRow(pick),
  setSpeed: (speed: Status["speed"]) => scene?.setSpeed(speed),
  setVolume: (volume: number) => scene?.setVolume(volume),
};
