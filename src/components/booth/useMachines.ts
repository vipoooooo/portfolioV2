import React from "react";
import { isNight } from "../../theme/night";
import type { CabinScene, Touch } from "../cabin/scene";
import type { Phase as CabinPhase } from "../cabin/run";
import type { Trouble } from "./camera";
import type { Spare } from "./gaze";
import type { Hall } from "./hall";
import type { LayoutName } from "./parts";
import { toFile } from "./save";
import type { BoothScene, Place } from "./scene";
import type { Phase } from "./session";
import type { makeSound } from "./sound";

interface Moment<Name> {
  phase: Name;
  taken: number;
  trouble: Trouble | null;
}
const FRESH = { phase: "idle", taken: 0, trouble: null } as const;

/** All that runs behind the card, once it has loaded. */
export interface Running {
  hall: Hall;
  sound: ReturnType<typeof makeSound>;
  booth: BoothScene;
  cabin?: CabinScene;
}

interface Parts {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  veilRef: React.RefObject<HTMLDivElement | null>;
  /** Nothing loads before someone comes near, and before its size is known. */
  layout: LayoutName | null;
  spare: (width: number) => Spare;
  onSave: () => void;
  /** Nothing is on paper any more. */
  onAnew: () => void;
}

/** Loads the first machine, then the second one, and follows what they do. */
export const useMachines = ({ canvasRef, veilRef, layout, spare, onSave, onAnew }: Parts) => {
  const runningRef = React.useRef<Running | null>(null);
  /** A print as a file, made ahead of the press on save. Only in memory. */
  const filesRef = React.useRef<(Promise<File> | null)[]>([null, null]);
  const [failed, setFailed] = React.useState(false);
  const [at, setAt] = React.useState(0);
  const [both, setBoth] = React.useState(false);
  const [booth, setBooth] = React.useState<Moment<Phase>>(FRESH);
  const [cabin, setCabin] = React.useState<Moment<CabinPhase>>(FRESH);
  const [place, setPlace] = React.useState<Place | null>(null);
  const [touches, setTouches] = React.useState<Touch[]>([]);
  const callsRef = React.useRef({ spare, onSave, onAnew });
  React.useEffect(() => {
    callsRef.current = { spare, onSave, onAnew };
  });

  React.useEffect(() => {
    if (!layout) return;
    let gone = false;
    const files = filesRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const calls = { spare: (width: number) => callsRef.current.spare(width), onSave: () => callsRef.current.onSave() };

    const start = async () => {
      const [{ startScene }, { loadFiles }, { makeSound }, { makeHall }] = await Promise.all([
        import("./scene"), import("./model"), import("./sound"), import("./hall"),
      ]);
      const model = await loadFiles(layout);
      // The letters in the steel are drawn with the site's own typefaces.
      await Promise.all(
        ['400 24px "Funnel Display"', '600 24px "Funnel Display"', "800 24px Inter", "600 24px Inter"].map((face) => document.fonts?.load(face))
      ).catch(() => {});
      const [canvas, veil] = [canvasRef.current, veilRef.current];
      if (gone || !canvas || !veil) return;
      const sound = makeSound();
      const hall = makeHall({ canvas, still, isNight, onTurn: setAt });
      const scene = startScene({
        canvas, stand: hall.stand(0), veil, files: model, layout, sound, still, ...calls,
        onPhase: (phase, taken) => {
          setBooth((was) => ({ phase, taken, trouble: phase === "asking" ? null : was.trouble }));
          if (phase !== "asking") return;
          files[0] = null;
          callsRef.current.onAnew();
        },
        onTrouble: (trouble) => setBooth((was) => ({ ...was, trouble })),
        onPlace: setPlace,
        onPrinted: (strip) => {
          files[0] = toFile(strip);
        },
      });
      hall.put(0, scene.machine);
      runningRef.current = { hall, sound, booth: scene };
      // The second one may fail to come; the first does not need it.
      await add(canvas, veil).catch(() => {});
    };

    const add = async (canvas: HTMLCanvasElement, veil: HTMLDivElement) => {
      const [{ startScene, hangPrints }, { loadFiles }] = await Promise.all([import("../cabin/scene"), import("../cabin/room")]);
      const viphou = new Image();
      viphou.src = "/work/viphou.webp";
      const [model] = await Promise.all([loadFiles(layout), viphou.decode()]);
      if (gone) return;
      const wall = await hangPrints(viphou);
      const running = runningRef.current;
      if (gone || !running) return;
      const { hall, sound } = running;
      const scene = startScene({
        canvas, stand: hall.stand(1), veil, files: model, wall, layout, sound, still, ...calls,
        onPhase: (phase, taken) => {
          setCabin((was) => ({ phase, taken, trouble: phase === "asking" ? null : was.trouble }));
          if (phase === "done") return;
          files[1] = null;
          callsRef.current.onAnew();
        },
        onTrouble: (trouble) => setCabin((was) => ({ ...was, trouble })),
        onTouch: setTouches,
        onPrinted: (print) => {
          files[1] = toFile(print, "photo-print.png");
        },
      });
      running.cabin = scene;
      await scene.ready;
      if (gone) return scene.machine.stop();
      hall.put(1, scene.machine);
      setBoth(true);
    };

    // Without WebGL or a connection the page simply goes on without it.
    start().catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      const running = runningRef.current;
      runningRef.current = null;
      if (running) {
        const { hall, sound } = running;
        hall.stop();
        sound.hush();
        sound.stop();
      }
      files.fill(null);
      setBooth(FRESH);
      setCabin(FRESH);
      setPlace(null);
      setTouches([]);
      setBoth(false);
      setAt(0);
    };
  }, [layout, canvasRef, veilRef]);

  /** The picture has another size, or there is more room around the machine. */
  const fit = React.useCallback(() => {
    const running = runningRef.current;
    if (!running) return;
    running.hall.fit();
    running.booth.fit();
    running.cabin?.fit();
  }, []);

  return { runningRef, filesRef, failed, at, both, booth, cabin, place, touches, fit };
};
