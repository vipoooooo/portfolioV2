import React from "react";
import { bring, bringLater, loadCode, OutdatedPage, release, savesData } from "./files";
import { farFrom, reach, runShort } from "./reach";
import { afterOthers, whenNear } from "./whenNear";

/**
 * `away`: nobody is near yet. `asked`: someone saves data, so they decide.
 * `coming`, `here`, and `lost`: it did not come, but may at the next try.
 * `never`: this browser cannot show it.
 */
export type Phase = "away" | "asked" | "coming" | "here" | "lost" | "never";

/** A piece that runs. */
export interface Running {
  stop: () => void;
  /** Resolves with the first picture of it. */
  shown: Promise<unknown>;
}

interface Parts<Code> {
  /** The section it stands in. */
  ref: React.RefObject<HTMLElement | null>;
  /** What it downloads; see `bring`. Nothing happens without them. */
  files: string[] | null;
  /** Brings its code. */
  code: () => Promise<Code>;
  /** Sets it up. Nothing comes back when it is not needed any more. */
  start: (code: Code, gone: () => boolean) => Promise<Running | null>;
  /** It may still be running from before: then there is nothing to wait for. */
  already?: () => Running | null;
  /** It goes before all others. */
  first?: boolean;
  /** The phone needed the memory for something else, and took the picture away. */
  onCrash?: () => void;
  /** Someone is in the middle of something, so it must not be put away. */
  busy?: () => boolean;
}

/** So far away the files begin to come. The piece itself is set up much later. */
const SOON = "1800px 0px";
/**
 * A phone that ran out of memory needs a moment, so it waits this long before
 * each new try, in milliseconds. After the last one it stays away until someone
 * asks for it.
 */
export const PAUSES = [700, 2000, 5000];
/** When it was fine for so long, the next trouble is a new one. */
const FINE = 20_000;
/** It is only put away once the scrolling has rested for so long. */
const REST = 300;
/** Some browsers do not know 3D at all, and trying again is no use. */
const knows3D = () => "WebGL2RenderingContext" in window;
/** What it says when the graphics card has no room: nothing comes, or something that is empty. */
const isGraphics = (error: unknown) => error instanceof TypeError || /webgl/i.test(String(error));

const whenVisible = () =>
  document.hidden
    ? new Promise<void>((done) => {
        const look = () => {
          if (document.hidden) return;
          document.removeEventListener("visibilitychange", look);
          done();
        };
        document.addEventListener("visibilitychange", look);
      })
    : Promise.resolve();

/** Brings a heavy piece of the page when someone comes near, and looks after it. */
export const usePiece = <Code>({ ref, files, code, start, already, first = false, onCrash, busy }: Parts<Code>) => {
  const [phase, setPhase] = React.useState<Phase>("away");
  /** Goes up with every new start. The canvas has to be a new one then. */
  const [turn, setTurn] = React.useState(0);
  const callsRef = React.useRef({ code, start, already, onCrash, busy });
  const triesRef = React.useRef(0);
  const sinceRef = React.useRef(Infinity);
  const wantedRef = React.useRef(false);
  const outdatedRef = React.useRef(false);
  React.useLayoutEffect(() => {
    callsRef.current = { code, start, already, onCrash, busy };
  });

  const list = files?.join();
  // Before anything is painted, for what is running already.
  React.useLayoutEffect(() => {
    const section = ref.current;
    if (!list || !section) return;
    const names = list.split(",");
    let gone = false;
    let running: Running | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let leave = () => {};

    /** Clears it away. Whatever is still on its way is stopped when it comes. */
    const clear = () => {
      gone = true;
      clearTimeout(timer);
      leave();
      soon.disconnect();
      window.removeEventListener("scroll", tidy);
      section.removeEventListener("webglcontextlost", crash, true);
      running?.stop();
      running = null;
    };
    const anew = () => setTurn((now) => now + 1);
    /** The graphics card gave up. It mostly only needs a moment, and less to do. */
    const trip = (now: Phase) => {
      clear();
      runShort();
      if (performance.now() - sinceRef.current > FINE) triesRef.current = 0;
      sinceRef.current = Infinity;
      const pause = PAUSES[triesRef.current++];
      if (pause === undefined) return setPhase("lost");
      setPhase(now);
      timer = setTimeout(anew, pause);
    };
    /** Far away it only takes up memory that the others need. */
    const tidy = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!running || farFrom(section) <= reach().far || callsRef.current.busy?.()) return;
        clear();
        setPhase("away");
        anew();
      }, REST);
    };

    const go = async () => {
      if (savesData() && !wantedRef.current) return setPhase("asked");
      setPhase("coming");
      try {
        const [module] = await Promise.all([loadCode(() => callsRef.current.code()), ...names.map(bring)]);
        await whenVisible();
        if (gone) return;
        const made = await callsRef.current.start(module, () => gone).catch((error) => {
          if (gone) return null;
          if (!isGraphics(error) || !knows3D()) throw error;
          trip("coming");
          return null;
        });
        release(names.filter((name) => name !== "engine.wasm"));
        if (gone) return made?.stop();
        running = made;
        await made?.shown;
        if (gone || !made) return;
        sinceRef.current = performance.now();
        setPhase("here");
        // They may have scrolled on while it was coming.
        tidy();
      } catch (error) {
        if (gone) return;
        outdatedRef.current = error instanceof OutdatedPage;
        setPhase(/webgl/i.test(String(error)) ? "never" : "lost");
      }
    };
    const soon = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      soon.disconnect();
      if (!savesData()) void afterOthers().then(() => !gone && bringLater(names));
    }, { rootMargin: SOON });
    running = callsRef.current.already?.() ?? null;
    if (running) setPhase("here");
    else {
      soon.observe(section);
      leave = whenNear(section, () => void go(), first);
    }

    // It does not bubble, so it is caught on its way down.
    const crash = () => {
      callsRef.current.onCrash?.();
      trip("away");
    };
    section.addEventListener("webglcontextlost", crash, true);
    window.addEventListener("scroll", tidy, { passive: true });
    return clear;
  }, [ref, list, turn, first]);

  /** Someone wants it now, or once more. */
  const again = React.useCallback(() => {
    if (outdatedRef.current) return window.location.reload();
    wantedRef.current = true;
    triesRef.current = 0;
    setPhase("coming");
    setTurn((now) => now + 1);
  }, []);

  return { phase, turn, again };
};
