import React from "react";
import { loadLetters } from "../shared/letters";
import { usePiece } from "../shared/usePiece";
import type { Trouble } from "./camera";
import { FIRST } from "./films";
import type { Spare } from "./gaze";
import type { LayoutName } from "./parts";
import { toFile } from "./save";
import type { BoothScene, Held, Places, Say } from "./scene";
import type { Phase } from "./session";
import type { Room } from "./useFull";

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
  room: () => Room & { spare: Spare };
  onSave: (slots: number[]) => void;
  onMaker: () => void;
  /** It is a page of its own, so nobody else has to wait. */
  alone?: boolean;
  /** Something new begins, so what was saved is old news. */
  onAnew: () => void;
}

/** Loads the booth, and follows what it does. */
export const useBooth = ({ sectionRef, canvasRef, veilRef, layout, alone, ...calls }: Parts) => {
  const boothRef = React.useRef<BoothScene | null>(null);
  /** The strips as files, made ahead of the press on save. Only in memory. */
  const filesRef = React.useRef(new Map<number, Promise<File>>());
  const [moment, setMoment] = React.useState(FRESH);
  const [places, setPlaces] = React.useState<Places | null>(null);
  /** How many strips there are, and what is seen; see `Moment` in `words`. */
  const [view, setView] = React.useState<{ strips: number; stop: 0 | 1 | null }>({ strips: 0, stop: null });
  /** The strips that are held up to choose from. */
  const [held, setHeld] = React.useState<Held[] | null>(null);
  /** Whether the mouse is over the big button, and what a hand does with a strip. */
  const [over, setOver] = React.useState(false);
  const [carried, setCarried] = React.useState<"hand" | "over" | null>(null);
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
    // Their photos are only in memory.
    busy: () => view.strips > 0 || moment.state !== "idle",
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
        room: () => callsRef.current.room(),
        // A phone that is turned gets another machine, with the same film in it.
        film: filmRef.current,
        onFilm: (next) => {
          filmRef.current = next;
          setFilm(next);
        },
        onSave: (slots) => callsRef.current.onSave(slots),
        onMaker: () => callsRef.current.onMaker(),
        onHover: setOver,
        onHeld: setCarried,
        onThrown: (slot) => {
          filesRef.current.delete(slot);
          callsRef.current.onAnew();
        },
        onPhase: (phase, taken) => {
          setMoment((was) => ({ state: phase, taken, trouble: phase === "asking" ? null : was.trouble }));
          if (phase !== "asking") return;
          callsRef.current.onAnew();
        },
        onTrouble: (trouble) => setMoment((was) => ({ ...was, trouble })),
        onPlaces: setPlaces,
        onView: (strips, stop) => setView((was) => (was.strips === strips && was.stop === stop ? was : { strips, stop })),
        onLineup: (strips) => {
          setHeld(strips);
          if (strips) callsRef.current.onAnew();
        },
        onPrinted: (slot, strip) => {
          const file = strip.then((sheet) => toFile(sheet));
          filesRef.current.set(slot, file);
          // Whoever saves finds out; until then nobody has to know.
          file.catch(() => {});
        },
      });
      boothRef.current = booth;
      if (sayRef.current) booth.say(sayRef.current);
      return {
        shown: booth.shown,
        stop: () => {
          boothRef.current = null;
          filesRef.current.clear();
          booth.stop();
          sound.hush();
          sound.stop();
          setMoment(FRESH);
          setView({ strips: 0, stop: null });
          setPlaces(null);
          setHeld(null);
          setOver(false);
          setCarried(null);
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
  return { ...piece, ...moment, ...view, held, over, carried, film, files, boothRef, filesRef, places, fit, say };
};
