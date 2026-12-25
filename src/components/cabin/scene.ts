import { Color, Raycaster, Vector2 } from "three";
import { isNight, onNight } from "../../theme/night";
import { openCamera, troubleOf, type Sitter, type Trouble } from "../booth/camera";
import { makeExposure } from "../booth/develop";
import type { Spare } from "../booth/gaze";
import type { Machine, Stand, Turning } from "../booth/hall";
import { followMouse } from "../booth/lean";
import type { LayoutName } from "../booth/parts";
import { AWAY } from "../booth/scene";
import type { Sound } from "../booth/sound";
import { Evening } from "../shared/evening";
import { develop, FILMS, FIRST, FRAMES, PRINTS, type Design, type Film } from "./design";
import { drawPrint } from "./draw";
import { drawPanel } from "./drawPanel";
import { DOTS, heightOf, keysOf, type Page, type Panel } from "./panel";
import { TAKES } from "./parts";
import { takePhoto } from "./photo";
import type { Files } from "./room";
import { Run, type News, type Phase } from "./run";
import { makeSamples } from "./samples";
import { drawSheet, type Sheet } from "./wall";
import { makeStage } from "./stage";
import { drawUpper } from "./upper";

/** Something on the touch screen, and where it is in the picture, in pixels. */
export interface Touch {
  id: string;
  label: string;
  on?: boolean;
  off?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The prints from before anyone was there, and the photos on them. */
export interface Wall {
  samples: HTMLCanvasElement[];
  sheet: Sheet;
  day: string;
}

/** Makes the prints that hang there, from one photo of Viphou. It takes a while. */
export const hangPrints = async (viphou: CanvasImageSource): Promise<Wall> => {
  const day = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const samples = makeSamples(viphou);
  return { samples, day, sheet: await drawSheet(samples, day) };
};

interface Parts {
  canvas: HTMLCanvasElement;
  stand: Stand;
  veil: HTMLElement;
  files: Files;
  /** What already hangs there. */
  wall: Wall;
  layout: LayoutName;
  still: boolean;
  sound: Sound;
  spare: (width: number) => Spare;
  onPhase: (phase: Phase, taken: number) => void;
  onTrouble: (trouble: Trouble) => void;
  onTouch: (touches: Touch[]) => void;
  onPrinted: (print: HTMLCanvasElement) => void;
  onSave: () => void;
}

const STEP = 0.25;
const VEIL = { quick: 0.6, still: 0.35 };
/** While nobody is there, another print is shown every so many seconds. */
const SHOW = 3.2;
const COME = 0.45;
const SHOWN: Design[] = [
  { shape: "strip", frame: "pink", film: "colour", sticker: "hearts" },
  { shape: "card", frame: "sky", film: "cool", sticker: "none" },
  { shape: "post", frame: "butter", film: "warm", sticker: "smiles" },
  { shape: "strip", frame: "black", film: "mono", sticker: "none" },
  { shape: "card", frame: "red", film: "colour", sticker: "stars" },
];
const STOP: Record<Phase, number> = { idle: 0, asking: 1, posing: 1, picking: 1, styling: 1, printing: 2, done: 2 };

const makeSheet = () => {
  const canvas = document.createElement("canvas");
  return { canvas, pen: canvas.getContext("2d") };
};

export const startScene = ({
  canvas, stand, veil, files, wall: { samples, sheet: prints, day }, layout, still, sound, spare, onPhase, onTrouble, onTouch, onPrinted, onSave,
}: Parts) => {
  const run = new Run(still);
  const evening = new Evening(isNight(), still);
  const stage = makeStage(stand, files, layout, prints);
  stage.lower.canvas.width = DOTS;
  stage.lower.canvas.height = heightOf(layout);
  const [low, high] = [stage.lower.canvas.getContext("2d"), stage.upper.canvas.getContext("2d")];
  const listeners = new AbortController();
  const { signal } = listeners;
  let seen = false;

  // --- Who sits there, and their photos. All of it only here, in memory.
  let sitter: Sitter | null = null;
  let photos: HTMLCanvasElement[] = [];
  let films: Panel["films"] = {};
  /** Photos that were developed already, by number and film. */
  let developed = new Map<string, HTMLCanvasElement>();
  let turns = 0;
  const exposure = makeExposure();
  /** What was just taken, for as long as it stays on the screen. */
  let frozen: HTMLCanvasElement | null = null;

  let design: Design = FIRST;
  let page: Page = "shape";
  let held: string | null = null;
  /** Which print is shown while nobody is there. */
  let shown = 0;
  let since = 0;
  let come = 1;
  const sheet = makeSheet();
  const tint = new Color("#ffffff");
  const toward = new Color("#ffffff");

  const forget = () => {
    photos = [];
    films = {};
    developed = new Map();
    frozen = null;
  };
  const sendAway = () => {
    sitter?.close();
    sitter = null;
  };

  const inFilm = (photo: number, film: Film) => {
    const name = `${photo} ${film}`;
    const made = developed.get(name) ?? develop(photos[photo], film);
    developed.set(name, made);
    return made;
  };
  /** Makes the print again, as it is now or as an example. */
  const compose = () => {
    const now = run.phase === "idle" ? SHOWN[shown] : design;
    const { width, height } = PRINTS[now.shape];
    [sheet.canvas.width, sheet.canvas.height] = [width, height];
    if (!sheet.pen) return;
    const pictures = run.phase === "idle"
      ? [0, 1, 2, 3].map((i) => develop(samples[(shown * 3 + i) % samples.length], now.film))
      : [0, 1, 2, 3].map((i) => (run.picks[i] === undefined ? undefined : inFilm(run.picks[i], now.film)));
    drawPrint(sheet.pen, now, pictures, day);
    toward.set(run.phase === "idle" ? "#ffffff" : FRAMES[now.frame].light);
  };

  const panel = (): Panel => ({
    phase: run.phase, taken: run.taken, picks: run.picks, printed: run.printed, page, design, photos, films, held,
  });
  const paintLower = () => {
    if (!low) return;
    drawPanel(low, layout, panel());
    stage.lower.renew();
  };
  const paintUpper = () => {
    if (!high) return;
    const photo = frozen;
    drawUpper(high, {
      phase: run.phase, count: run.count, print: sheet.canvas, come,
      design: run.phase === "idle" ? SHOWN[shown] : design,
      sitter: photo ? { source: photo, mirrored: false, raw: false, size: () => [photo.width, photo.height] } : sitter,
    });
    stage.upper.renew();
  };

  /** Tells the page where every key is, seen from where the eye is going. */
  const place = () => {
    stage.look(STOP[run.phase]);
    const tall = heightOf(layout);
    onTouch(keysOf(layout, panel()).map(({ id, label, on, off, box }) => {
      // Before the door the screen is small, so all of it is the key.
      const { x, y, width, height } = id === "start" ? { x: 0, y: 0, width: DOTS, height: tall }
        : { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 };
      const corners = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]].map(([u, v]) => stage.onLower(u / DOTS, v / tall));
      const [left, top] = [Math.min(...corners.map((one) => one.x)), Math.min(...corners.map((one) => one.y))];
      return {
        id, label, on, off, x: left, y: top,
        width: Math.max(...corners.map((one) => one.x)) - left, height: Math.max(...corners.map((one) => one.y)) - top,
      };
    }));
  };
  /** After anything that was chosen or that happened. */
  const refresh = () => {
    paintLower();
    paintUpper();
    place();
    wake();
  };

  const leave = () => {
    if (run.phase !== "asking" && run.phase !== "posing") return;
    turns += 1;
    sendAway();
    forget();
    run.leave();
    compose();
    tell([]);
    refresh();
  };

  const begin = async () => {
    if (!stand.on() || (run.phase !== "idle" && run.phase !== "done")) return;
    const turn = ++turns;
    forget();
    run.ask();
    compose();
    tell([]);
    refresh();
    let next: Sitter;
    try {
      next = await openCamera(() => {
        leave();
        onTrouble("busy");
      });
    } catch (error) {
      if (turn !== turns) return;
      leave();
      onTrouble(troubleOf(error));
      return;
    }
    if (turn !== turns) {
      next.close();
      return;
    }
    sitter = next;
    exposure.restart();
    run.start();
    tell([]);
    refresh();
  };

  const shoot = () => {
    if (!sitter) return;
    frozen = takePhoto(sitter, exposure.levels);
    photos = [...photos, frozen];
    // From here on nobody is looking.
    if (photos.length === TAKES) sendAway();
  };

  let told = "";
  const tell = (news: News[]) => {
    for (const one of news) {
      if (one === "count") sound.play(run.count === 1 ? "last" : "count");
      if (one === "shoot") {
        shoot();
        sound.play("shoot");
      }
      if (one === "thaw") frozen = null;
      if (one === "pick") compose();
      if (one === "print") {
        const { own } = stage;
        [own.sheet.width, own.sheet.height] = [sheet.canvas.width, sheet.canvas.height];
        own.sheet.getContext("2d")?.drawImage(sheet.canvas, 0, 0);
        own.renew(design.shape);
        sound.play("print");
      }
      if (one === "land") sound.play("land");
      if (one === "done") onPrinted(sheet.canvas);
      if (one === "stick") sound.play("stick");
    }
    if (news.length) refresh();
    const now = `${run.phase} ${run.taken}`;
    if (now === told) return;
    told = now;
    onPhase(run.phase, run.taken);
  };

  /** Something on the lower screen was touched. */
  const touch = (id: string) => {
    if (!stand.on() || !keysOf(layout, panel()).some((key) => key.id === id && !key.off)) return;
    sound.unlock();
    sound.play("tap");
    const [kind, name] = id.split(":");
    if (id === "start") return void begin();
    if (id === "stop") return leave();
    if (kind === "photo") {
      run.pick(Number(name));
    } else if (id === "next") {
      run.style();
      films = Object.fromEntries(Object.keys(FILMS).map((film) => [film, inFilm(run.picks[0], film as Film)]));
    } else if (id === "back") run.back();
    else if (id === "print") run.print();
    else if (kind === "page") page = name as Page;
    else design = { ...design, [kind]: name };
    if (kind !== "page" && id !== "print") {
      compose();
      if (kind === "shape" && !still) come = 0;
    }
    tell([]);
    refresh();
  };

  const draw = (turning: Turning | null = null) => {
    if (!turning && !stand.on()) return;
    veil.style.opacity = String(run.flash * (still ? VEIL.still : VEIL.quick));
    stage.draw({
      stop: run.stop, lean: mouse.lean, flash: run.flash, tint, drop: run.drop, tilt: run.tilt, kept: run.kept,
      ring: 1 + 0.35 * run.drop * (run.kept ? 0 : 1),
    }, evening, turning);
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    const seconds = Math.min(Math.max((time - last) / 1000, 0), STEP);
    last = time;
    const { printed, stop } = run;
    tell(run.step(seconds));
    evening.step(seconds);
    mouse.follow(seconds);
    if (sitter) exposure.follow(sitter, seconds, time);
    if (run.printed !== printed) paintLower();
    const coming = come < 1;
    if (coming) come = Math.min(come + seconds / COME, 1);
    if (coming || run.phase === "posing") paintUpper();
    const near = Math.abs(tint.r - toward.r) + Math.abs(tint.g - toward.g) + Math.abs(tint.b - toward.b) < 0.004;
    if (near || still) tint.copy(toward);
    else tint.lerp(toward, 1 - Math.exp(-7 * seconds));
    if (seen) draw();
    const resting = run.resting && evening.resting && mouse.resting && near && come === 1 && stop === run.stop;
    frame = resting ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || signal.aborted) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    stage.fit(width, height, spare(width));
    place();
    draw();
    wake();
  };

  // --- What hands do on the picture itself; the screen has its own keys.
  const mouse = followMouse({ canvas, signal, on: stand.on, still, wake });
  const rays = new Raycaster();
  const onPrint = (event: MouseEvent) => {
    if (!stand.on() || run.phase !== "done") return false;
    const box = canvas.getBoundingClientRect();
    rays.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), stage.camera);
    return rays.intersectObject(stage.own.paper).length > 0;
  };
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" && stand.on()) canvas.dataset.over = onPrint(event) ? "strip" : "";
  }, { signal });
  canvas.addEventListener("click", (event) => {
    if (onPrint(event)) onSave();
  }, { signal });

  // --- When nobody can be sitting there any more, the camera goes off.
  let hidden: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hidden);
    if (document.hidden) hidden = setTimeout(leave, AWAY);
  }, { signal });
  window.addEventListener("pagehide", leave, { signal });

  const showing = setInterval(() => {
    since += 0.4;
    if (since < SHOW || still || !seen || !stand.on() || run.phase !== "idle" || !run.resting || document.hidden) return;
    since = 0;
    shown = (shown + 1) % SHOWN.length;
    come = 0;
    compose();
    wake();
  }, 400);

  compose();
  paintLower();
  paintUpper();
  fit();
  const sight = new IntersectionObserver(([{ isIntersecting }]) => {
    seen = isIntersecting;
    if (!seen) return;
    draw();
    wake();
  });
  sight.observe(canvas);
  const near = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) leave();
  }, { rootMargin: "50% 0px" });
  near.observe(canvas);
  const stopListening = onNight(() => {
    evening.turn(isNight());
    draw();
    wake();
  });

  const machine: Machine = {
    free: () => run.phase === "idle" || run.phase === "done",
    paint: draw,
    face: (on) => {
      if (!on) return;
      since = 0;
      place();
      wake();
    },
    stop: () => {
      leave();
      sendAway();
      forget();
      listeners.abort();
      stopListening();
      clearTimeout(hidden);
      clearInterval(showing);
      sight.disconnect();
      near.disconnect();
      cancelAnimationFrame(frame);
      stage.dispose();
    },
  };

  return {
    machine,
    fit,
    /** Gets day and night ready, before it can be turned to the front. */
    ready: stage.warm(isNight()).catch(() => {}),
    touch,
    /** A finger is on a key, or on none. */
    hold: (id: string | null) => {
      if (held === id) return;
      held = id;
      paintLower();
      wake();
    },
    begin: () => {
      sound.unlock();
      void begin();
    },
    /** From the print back to its colours. */
    change: () => {
      run.back();
      tell([]);
      refresh();
    },
    stick: () => {
      sound.unlock();
      run.stick();
      forget();
      compose();
      tell([]);
      refresh();
    },
    leave,
  };
};
export type CabinScene = ReturnType<typeof startScene>;
