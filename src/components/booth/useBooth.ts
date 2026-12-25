import React from "react";
import { loadLetters } from "../shared/letters";
import { usePiece } from "../shared/usePiece";
import type { Trouble } from "./camera";
import type { Spare } from "./gaze";
import type { LayoutName } from "./parts";
import { toFile } from "./save";
import type { BoothScene, Place } from "./scene";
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
  /** Nothing is on paper any more. */
  onAnew: () => void;
}

/** Loads the booth, and follows what it does. */
export const useBooth = ({ sectionRef, canvasRef, veilRef, layout, spare, onSave, onAnew }: Parts) => {
  const boothRef = React.useRef<BoothScene | null>(null);
  /** The strip as a file, made ahead of the press on save. Only in memory. */
  const fileRef = React.useRef<Promise<File> | null>(null);
  const [moment, setMoment] = React.useState(FRESH);
  const [place, setPlace] = React.useState<Place | null>(null);
  const callsRef = React.useRef({ spare, onSave, onAnew });
  React.useEffect(() => {
    callsRef.current = { spare, onSave, onAnew };
  });

  const files = React.useMemo(() => layout && filesFor(layout), [layout]);
  const piece = usePiece({
    ref: sectionRef,
    files,
    code: () => Promise.all([import("./scene"), import("./model"), import("./sound")]),
    start: async ([{ startScene }, { loadFiles }, { makeSound }], gone) => {
      const model = await loadFiles(layout!);
      // The letters in the steel are drawn with the site's own typefaces.
      await loadLetters('400 24px "Funnel Display"', '600 24px "Funnel Display"', "800 24px Inter", "600 24px Inter");
      const [canvas, veil] = [canvasRef.current, veilRef.current];
      if (gone() || !canvas || !veil) return null;
      const sound = makeSound();
      const booth = startScene({
        canvas, veil, files: model, layout: layout!, sound,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        spare: (width) => callsRef.current.spare(width),
        onSave: () => callsRef.current.onSave(),
        onPhase: (phase, taken) => {
          setMoment((was) => ({ state: phase, taken, trouble: phase === "asking" ? null : was.trouble }));
          if (phase !== "asking") return;
          fileRef.current = null;
          callsRef.current.onAnew();
        },
        onTrouble: (trouble) => setMoment((was) => ({ ...was, trouble })),
        onPlace: setPlace,
        onPrinted: (strip) => {
          fileRef.current = toFile(strip);
        },
      });
      boothRef.current = booth;
      return {
        shown: booth.shown,
        stop: () => {
          boothRef.current = fileRef.current = null;
          booth.stop();
          sound.hush();
          sound.stop();
          setMoment(FRESH);
          setPlace(null);
        },
      };
    },
  });

  /** The picture has another size, or there is more room around the machine. */
  const fit = React.useCallback(() => boothRef.current?.fit(), []);
  return { ...piece, ...moment, files, boothRef, fileRef, place, fit };
};
