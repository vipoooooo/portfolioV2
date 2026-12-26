import React from "react";
import { loadLetters } from "../shared/letters";
import { usePiece } from "../shared/usePiece";
import type { Trouble } from "./camera";
import { FIRST } from "./films";
import type { Spare } from "./gaze";
import type { LayoutName } from "./parts";
import { toFile } from "./save";
import type { BoothScene, Places, Say } from "./scene";
import type { Phase } from "./session";

interface Moment {
  state: Phase;
  taken: number;
  trouble: Trouble | null;
}
const FRESH: Moment = { state: "idle", taken: 0, trouble: null };

const filesFor = (layout: LayoutName) => [`booth-${layout}.glb`, `booth-${layout}-shade.webp`, `booth-${layout}-wall.webp`];

interface Parts {
  sectionRef: React.RefObject<HTMLElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  veilRef: React.RefObject<HTMLDivElement | null>;
  /** Nothing loads before its size is known. */
  layout: LayoutName | null;
  spare: (width: number) => Spare;
  onSave: () => void;
  onKey: () => void;
  onMaker: () => void;
  /** It is a page of its own, so nobody else has to wait. */
  alone?: boolean;
  /** Nothing is on paper any more. */
  onAnew: () => void;
}

/** Loads the booth, and follows what it does. */
export const useBooth = ({ sectionRef, canvasRef, veilRef, layout, alone, ...calls }: Parts) => {
  const boothRef = React.useRef<BoothScene | null>(null);
  /** The strip as a file, made ahead of the press on save. Only in memory. */
  const fileRef = React.useRef<Promise<File> | null>(null);
  const [moment, setMoment] = React.useState(FRESH);
  const [places, setPlaces] = React.useState<Places | null>(null);
  const [film, setFilm] = React.useState(FIRST);
  /** What the machine has to say now, also for one that comes later. */
  const sayRef = React.useRef<Say | null>(null);
  const filmRef = React.useRef(FIRST);
  const callsRef = React.useRef(calls);
  React.useEffect(() => {
    callsRef.current = calls;
  });

  const files = React.useMemo(() => layout && filesFor(layout), [layout]);
  const piece = usePiece({
    ref: sectionRef,
    files,
    first: alone,
    code: () => Promise.all([import("./scene"), import("./model"), import("./sound")]),
    start: async ([{ startScene }, { loadFiles }, { makeSound }], gone) => {
      const model = await loadFiles(layout!);
      // The letters in the steel are drawn with the site's own typefaces.
      await loadLetters('400 24px "Funnel Display"', '600 24px "Funnel Display"', "800 24px Inter", "600 24px Inter");
      const [canvas, veil] = [canvasRef.current, veilRef.current];
      if (gone() || !canvas || !veil) return null;
      const sound = makeSound();
      const booth = startScene({
        canvas, veil, files: model, layout: layout!, alone, sound,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        spare: (width) => callsRef.current.spare(width),
        // A phone that is turned gets another machine, with the same film in it.
        film: filmRef.current,
        onFilm: (next) => {
          filmRef.current = next;
          setFilm(next);
        },
        onSave: () => callsRef.current.onSave(),
        onKey: () => callsRef.current.onKey(),
        onMaker: () => callsRef.current.onMaker(),
        onPhase: (phase, taken) => {
          setMoment((was) => ({ state: phase, taken, trouble: phase === "asking" ? null : was.trouble }));
          if (phase !== "asking") return;
          fileRef.current = null;
          callsRef.current.onAnew();
        },
        onTrouble: (trouble) => setMoment((was) => ({ ...was, trouble })),
        onPlaces: setPlaces,
        onPrinted: (strip) => {
          fileRef.current = strip.then((sheet) => toFile(sheet));
          // Whoever saves finds out; until then nobody has to know.
          fileRef.current.catch(() => {});
        },
      });
      boothRef.current = booth;
      if (sayRef.current) booth.say(sayRef.current);
      return {
        shown: booth.shown,
        stop: () => {
          boothRef.current = fileRef.current = null;
          booth.stop();
          sound.hush();
          sound.stop();
          setMoment(FRESH);
          setPlaces(null);
        },
      };
    },
  });

  /** The picture has another size, or there is more room around the machine. */
  const fit = React.useCallback(() => boothRef.current?.fit(), []);
  const say = React.useCallback((now: Say) => {
    sayRef.current = now;
    boothRef.current?.say(now);
  }, []);
  return { ...piece, ...moment, film, files, boothRef, fileRef, places, fit, say };
};
