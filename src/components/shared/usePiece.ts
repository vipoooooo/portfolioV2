import React from "react";
import { bring, bringLater, loadCode, OutdatedPage, release, savesData } from "./files";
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
}

/** So far away the files begin to come. The piece itself is set up much later. */
const SOON = "1800px 0px";
/** After so many crashes it stays away until someone asks for it. */
const CRASHES = 3;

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
export const usePiece = <Code>({ ref, files, code, start, already, first = false, onCrash }: Parts<Code>) => {
  const [phase, setPhase] = React.useState<Phase>("away");
  /** Goes up with every new start. The canvas has to be a new one then. */
  const [turn, setTurn] = React.useState(0);
  const callsRef = React.useRef({ code, start, already, onCrash });
  const crashesRef = React.useRef(0);
  const wantedRef = React.useRef(false);
  const outdatedRef = React.useRef(false);
  React.useLayoutEffect(() => {
    callsRef.current = { code, start, already, onCrash };
  });

  const list = files?.join();
  // Before anything is painted, for what is running already.
  React.useLayoutEffect(() => {
    const section = ref.current;
    if (!list || !section) return;
    const names = list.split(",");
    let gone = false;
    let running: Running | null = null;

    const go = async () => {
      if (savesData() && !wantedRef.current) return setPhase("asked");
      setPhase("coming");
      try {
        const [module] = await Promise.all([loadCode(() => callsRef.current.code()), ...names.map(bring)]);
        await whenVisible();
        if (gone) return;
        const made = await callsRef.current.start(module, () => gone);
        release(names.filter((name) => name !== "engine.wasm"));
        if (gone) return made?.stop();
        running = made;
        await made?.shown;
        if (!gone && made) setPhase("here");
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
    let leave = () => {};
    if (running) setPhase("here");
    else {
      soon.observe(section);
      leave = whenNear(section, () => void go(), first);
    }

    // It does not bubble, so it is caught on its way down.
    const crash = () => {
      callsRef.current.onCrash?.();
      crashesRef.current += 1;
      if (crashesRef.current >= CRASHES) return setPhase("lost");
      setPhase("away");
      setTurn((now) => now + 1);
    };
    section.addEventListener("webglcontextlost", crash, true);
    return () => {
      gone = true;
      leave();
      soon.disconnect();
      section.removeEventListener("webglcontextlost", crash, true);
      running?.stop();
    };
  }, [ref, list, turn, first]);

  /** Someone wants it now, or once more. */
  const again = React.useCallback(() => {
    if (outdatedRef.current) return window.location.reload();
    wantedRef.current = true;
    crashesRef.current = 0;
    setPhase("coming");
    setTurn((now) => now + 1);
  }, []);

  return { phase, turn, again };
};
