import { Vector3 } from "three";
import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import { openCamera, troubleOf, type Sitter, type Trouble } from "./camera";
import { makeExposure, takePhoto } from "./develop";
import { watchHands } from "./hands";
import type { Files } from "./model";
import { SHOTS, SIZES, type LayoutName } from "./parts";
import { Session, type News, type Phase } from "./session";
import type { Sound } from "./sound";
import { makeStage } from "./stage";
import { frames } from "./strip";
import type { Spare } from "./gaze";
import type { Machine, Stand, Turning } from "./hall";

/** Where a part is in the picture, in pixels: its middle and its size. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Parts {
  canvas: HTMLCanvasElement;
  /** Where it stands; the picture is shared with other machines. */
  stand: Stand;
  /** A white sheet over the picture, for the flash. */
  veil: HTMLElement;
  files: Files;
  layout: LayoutName;
  /** Without motion, things are simply where they end up. */
  still: boolean;
  sound: Sound;
  spare: (width: number) => Spare;
  onPhase: (phase: Phase, taken: number) => void;
  onTrouble: (trouble: Trouble) => void;
  onPlace: (button: Place) => void;
  /** The strip is in the tray, as a flat picture. */
  onPrinted: (strip: HTMLCanvasElement) => void;
  /** Someone tapped the strip. */
  onSave: () => void;
}

/** Longest step that is worked out at once, in seconds. */
const STEP = 0.25;
/** A tab may be out of sight for so long before the camera goes off, in milliseconds. */
export const AWAY = 20_000;
/** How white the picture turns when it flashes; softer for those who asked. */
const VEIL = { quick: 0.6, still: 0.35 };

export const startScene = ({
  canvas, stand, veil, files, layout, still, sound, spare, onPhase, onTrouble, onPlace, onPrinted, onSave,
}: Parts) => {
  const sizes = SIZES[layout];
  const session = new Session(still);
  const evening = new Evening(isNight(), still);
  const stage = makeStage(stand, files, layout);
  const listeners = new AbortController();
  const { signal } = listeners;
  let warm = false;
  let seen = false;

  // --- Who sits in the booth, and the photos of them. All of it only here.
  let sitter: Sitter | null = null;
  let photos: HTMLCanvasElement[] = [];
  /** Counts the tries, so that a camera that comes too late is turned off. */
  let turns = 0;

  const exposure = makeExposure();

  const sendAway = () => {
    sitter?.close();
    sitter = null;
  };
  /** Everything off, wherever it was. A strip that is being printed still comes. */
  const leave = () => {
    if (session.phase !== "asking" && session.phase !== "posing") return;
    turns += 1;
    sendAway();
    stage.showLive(null);
    photos = [];
    session.cancel();
    tell([]);
    wake();
  };

  const begin = async () => {
    if (!stand.on() || (session.phase !== "idle" && session.phase !== "done")) return;
    const turn = ++turns;
    photos = [];
    session.ask();
    tell([]);
    wake();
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
    stage.showLive(sitter);
    session.start();
    tell([]);
    wake();
  };

  const shoot = () => {
    if (!sitter) return;
    const { width, height } = frames[0];
    const photo = takePhoto(sitter, [width, height], session.taken, exposure.levels);
    photos.push(photo);
    // It stays on the glass for a moment, so that everyone sees what it became.
    stage.showLive({ source: photo, mirrored: false, raw: false, size: () => [photo.width, photo.height] });
    // Four are enough: from here on nobody is looking.
    if (photos.length === SHOTS) sendAway();
  };

  let told = "";
  const tell = (news: News[]) => {
    for (const one of news) {
      if (one === "press") sound.play("press");
      if (one === "count") sound.play(session.count === 1 ? "last" : "count");
      if (one === "shoot") {
        shoot();
        sound.play("shoot");
      }
      if (one === "thaw") stage.showLive(sitter);
      if (one === "print") {
        stage.printStrip((pen, shot) => photos[shot] && pen.drawImage(photos[shot], 0, 0, frames[shot].width, frames[shot].height));
        sound.play("print");
      }
      if (one === "land") sound.play("land");
      if (one === "done") {
        stage.showLive(null);
        onPrinted(stage.sheet);
      }
    }
    const now = `${session.phase} ${session.taken}`;
    if (now === told) return;
    told = now;
    onPhase(session.phase, session.taken);
  };

  const draw = (turning: Turning | null = null) => {
    if (!warm || !(turning || stand.on())) return;
    veil.style.opacity = String(session.flash * (still ? VEIL.still : VEIL.quick));
    const { pressed, flash, focus, live, strip, tilt, lamps, count } = session;
    stage.draw({ pressed, flash, focus, live, strip, tilt, lamps, count, lean: hands.lean }, evening, turning);
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    const seconds = Math.min(Math.max((time - last) / 1000, 0), STEP);
    last = time;
    tell(session.step(seconds));
    evening.step(seconds);
    hands.follow(seconds);
    if (sitter) stage.setLevels(exposure.follow(sitter, seconds, time));
    if (seen) draw();
    const resting = session.resting && evening.resting && hands.resting;
    frame = resting ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || signal.aborted) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Tells the page where the button is, seen from the first stop. */
  const place = () => {
    const [x, y, r] = sizes.button;
    stage.look(0);
    const from = stage.onPicture(new Vector3(x - 1.15 * r, y + 1.15 * r, sizes.face));
    const to = stage.onPicture(new Vector3(x + 1.15 * r, y - 1.15 * r, sizes.face));
    onPlace({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, width: to.x - from.x, height: to.y - from.y });
  };

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    stage.fit(width, height, spare(width));
    place();
    draw();
    wake();
  };

  // --- What hands do.
  const release = (meant: boolean) => {
    if (!session.held) return;
    session.held = false;
    if (meant) void begin();
    wake();
  };
  const press = () => {
    session.press();
    wake();
  };

  const hands = watchHands({
    canvas, on: stand.on, signal, still, camera: stage.camera, sizes, unlock: sound.unlock, press, release, wake,
    strip: () => (session.phase === "done" ? stage.strip : null), onSave,
  });

  // --- When nobody can be sitting there any more, the camera goes off.
  let hidden: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hidden);
    if (document.hidden) hidden = setTimeout(leave, AWAY);
  }, { signal });
  window.addEventListener("pagehide", leave, { signal });

  fit();
  const show = () => {
    warm = true;
    draw();
  };
  stage.warm(isNight(), show).catch(() => {
    if (!signal.aborted) show();
  });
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
    free: () => session.phase === "idle" || session.phase === "done",
    paint: draw,
    face: (on) => {
      if (on) wake();
      else veil.style.opacity = "0";
    },
    stop: () => {
      leave();
      sendAway();
      listeners.abort();
      stopListening();
      clearTimeout(hidden);
      for (const observer of [sight, near]) observer.disconnect();
      cancelAnimationFrame(frame);
      stage.dispose();
    },
  };

  return {
    machine,
    /** For the keyboard and for screen readers. */
    press: () => {
      sound.unlock();
      press();
    },
    release: (meant = true) => {
      if (meant) sound.unlock();
      release(meant);
    },
    /** Four photos of whoever is there. */
    begin: () => {
      sound.unlock();
      void begin();
    },
    leave,
    fit,
  };
};
export type BoothScene = ReturnType<typeof startScene>;
