import { Vector3 } from "three";
import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import { openCamera, troubleOf, type Picture, type Sitter, type Trouble } from "./camera";
import { Controls } from "./controls";
import { makeExposure, makeKeepsake, printOn, takePhoto, type Light } from "./develop";
import { cubeOf, FILMS } from "./films";
import { watchHands } from "./hands";
import type { Files } from "./model";
import type { Meaning } from "./panel";
import { SHOTS, type LayoutName } from "./parts";
import { FACE, spotsOf, type PartName } from "./places";
import { Session, type News, type Phase } from "./session";
import type { Sound } from "./sound";
import { makeStage } from "./stage";
import { frames, LARGE } from "./strip";
import { Trial } from "./trial";
import type { Spare } from "./gaze";

/** Where a part is in the picture, in pixels: its middle and its size. */
export interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** Where the parts are that can be used now. */
export type Places = Partial<Record<PartName, Place>>;

/** What the page tells the machine. */
export interface Say extends Meaning {
  text: string;
}

interface Parts {
  canvas: HTMLCanvasElement;
  /** A white sheet over the picture, for the flash. */
  veil: HTMLElement;
  files: Files;
  layout: LayoutName;
  /** Without motion, things are simply where they end up. */
  still: boolean;
  sound: Sound;
  spare: (width: number) => Spare;
  /** The film that is in it. */
  film: number;
  onPhase: (phase: Phase, taken: number) => void;
  onTrouble: (trouble: Trouble) => void;
  onPlaces: (places: Places) => void;
  onFilm: (film: number) => void;
  /** The strip to take home, once it is made. */
  onPrinted: (strip: Promise<HTMLCanvasElement>) => void;
  /** Someone wants to keep the strip. */
  onSave: () => void;
  /** Someone pressed the tiny button, or the badge. */
  onKey: () => void;
  onBadge: () => void;
}

export interface Photo {
  /** As the camera saw it, so that it can go on another film later. */
  raw: HTMLCanvasElement;
  /** The same, as small as it is on the strip in the tray. */
  small: HTMLCanvasElement;
  light: Light;
  /** The film it is on, and what that looks like. */
  film: number;
  paper: HTMLCanvasElement;
}

/** Longest step that is worked out at once, in seconds. */
const STEP = 0.25;
/** A tab may be out of sight for so long before the camera goes off, in milliseconds. */
export const AWAY = 20_000;
/** So long the camera waits for someone who only looks into the glass, in seconds. */
const PATIENCE = 90;
/** The dial has to rest so long before the strip is made into a file, in seconds. */
const SETTLED = 0.35;
/** Between two films that are made ready ahead, in milliseconds. */
const REST = 60;
/** How white the picture turns when it flashes; softer for those who asked. */
const VEIL = { quick: 0.6, still: 0.35 };

export const startScene = ({
  canvas, veil, files, layout, still, sound, spare, onPhase, onTrouble, onPlaces, onFilm, onPrinted, onSave, onKey, onBadge, film,
}: Parts) => {
  const session = new Session(still);
  const controls = new Controls(film, still);
  const evening = new Evening(isNight(), still);
  const stage = makeStage(canvas, files, layout);
  const listeners = new AbortController();
  const { signal } = listeners;
  let warm = false;
  let seen = false;

  // --- Who sits in the booth, and the photos of them. All of it only here.
  let sitter: Sitter | null = null;
  let photos: Photo[] = [];
  /** Counts the tries, so that a camera that comes too late is turned off. */
  let turns = 0;

  const exposure = makeExposure();
  const trial = new Trial((picture, light) => {
    stage.showLive(picture);
    stage.setLight(light);
  }, still);

  /**
   * The colours of a film take a moment to work out. Once someone uses the
   * machine that is done ahead, one film at a time, so that the dial turns
   * smoothly. Whoever only scrolls by does not pay for it.
   */
  let ready = 0;
  let preparing: ReturnType<typeof setTimeout> | undefined;
  const prepare = () => {
    trial.prepare().catch(() => {});
    if (preparing !== undefined || ready >= FILMS.length) return;
    preparing = setTimeout(() => {
      preparing = undefined;
      // From the one that is in it, to both sides.
      const aside = ready % 2 ? (ready + 1) / 2 : -ready / 2;
      cubeOf(FILMS[(film + aside + FILMS.length) % FILMS.length]);
      ready += 1;
      prepare();
    }, REST);
  };

  // --- The strip, on the film that is in the machine now.
  /** So long ago the strip changed, or null when it is a file already. */
  let changed: number | null = null;
  const drawStrip = () =>
    stage.printStrip((pen, shot) => photos[shot] && pen.drawImage(photos[shot].paper, 0, 0, frames[shot].width, frames[shot].height));
  const develop = (photo: Photo) => {
    photo.film = controls.film;
    photo.paper = printOn(FILMS[photo.film], photo.small, photo.light, photos.indexOf(photo) + 1);
  };
  const isPrinted = () => (session.phase === "printing" || session.phase === "done") && photos.length === SHOTS;
  const stale = () => (isPrinted() ? photos.find(({ film }) => film !== controls.film) : undefined);
  const handOver = () => {
    if (changed === null || session.phase !== "done") return;
    changed = null;
    onPrinted(makeKeepsake(FILMS[controls.film], [...photos]));
  };
  /** One photo at a time, so that the dial keeps turning smoothly. */
  const redevelop = (seconds: number) => {
    const old = stale();
    if (old) {
      develop(old);
      drawStrip();
      changed = 0;
    } else if (changed !== null && (changed += seconds) >= SETTLED) handOver();
  };
  /** Everything that is still to do, at once. */
  const finishStrip = () => {
    for (let old = stale(); old; old = stale()) {
      develop(old);
      changed = 0;
    }
    drawStrip();
  };
  const save = () => {
    if (session.phase !== "done") return;
    if (stale()) finishStrip();
    handOver();
    onSave();
  };

  const sendAway = () => {
    sitter?.close();
    sitter = null;
  };
  /** So long nobody touched the machine while the glass is a mirror. */
  let waited = 0;
  const isSitting = () => ["asking", "ready", "posing"].includes(session.phase);
  /** Everything off, wherever it was. A strip that is being printed still comes. */
  const leave = () => {
    if (!isSitting()) return;
    turns += 1;
    sendAway();
    stage.showLive(null);
    photos = [];
    session.cancel();
    tell([]);
    wake();
  };

  const begin = async () => {
    // They have seen themselves, and picked a film.
    if (session.phase === "ready") {
      session.start();
      tell([]);
      return wake();
    }
    if (session.phase !== "idle" && session.phase !== "done") return;
    /** Whoever wants four more knows all that. */
    const again = session.phase === "done";
    const turn = ++turns;
    prepare();
    photos = [];
    changed = null;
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
    trial.stop();
    stage.showLive(sitter);
    if (again) session.start();
    else session.sit();
    waited = 0;
    tell([]);
    wake();
  };

  const shoot = () => {
    if (!sitter) return;
    const { width, height } = frames[0];
    const raw = takePhoto(sitter, [width * LARGE, height * LARGE]);
    const still: Picture = { source: raw, mirrored: false, raw: true, size: () => [raw.width, raw.height] };
    const small = takePhoto(still, [width, height]);
    const photo: Photo = { raw, small, light: exposure.light, film: -1, paper: small };
    photos.push(photo);
    develop(photo);
    // It stays on the glass for a moment, so that everyone sees what it became.
    stage.showLive(still);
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
        finishStrip();
        sound.play("print");
      }
      if (one === "land") sound.play("land");
      if (one === "done") {
        stage.showLive(null);
        changed = 0;
        if (!stale()) handOver();
      }
    }
    const now = `${session.phase} ${session.taken}`;
    if (now === told) return;
    told = now;
    controls.light(session.phase);
    place();
    onPhase(session.phase, session.taken);
  };

  const draw = () => {
    if (!warm) return;
    veil.style.opacity = String(session.flash * (still ? VEIL.still : VEIL.quick));
    const { pressed, flash, focus, live, strip, tilt, lamps, count } = session;
    stage.draw({ pressed, flash, focus, live: Math.max(live, trial.shown), strip, tilt, lamps, count, lean: hands.lean, panel: controls }, evening);
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    const seconds = Math.min(Math.max((time - last) / 1000, 0), STEP);
    last = time;
    tell(session.step(seconds));
    evening.step(seconds);
    hands.follow(seconds);
    controls.step(seconds);
    redevelop(seconds);
    if (trial.step(seconds) && !isSitting()) stage.showLive(null);
    if (sitter) stage.setLight(exposure.follow(sitter, seconds, time));
    if (session.phase === "ready" && (waited += seconds) > PATIENCE) leave();
    if (seen) draw();
    const resting = session.resting && evening.resting && hands.resting && controls.resting && trial.resting && changed === null && !stale();
    frame = resting ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || signal.aborted) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Tells the page where everything is, seen from the stop that the eye goes to. */
  const place = () => {
    const stop = isPrinted() ? 1 : 0;
    stage.look(stop);
    const places: Places = {};
    for (const { name, area: [x, y, wide, high], stops } of spotsOf(layout)) {
      if (!stops.includes(stop) || places[name]) continue;
      const from = stage.onPicture(new Vector3(x - wide / 2, y + high / 2, FACE));
      const to = stage.onPicture(new Vector3(x + wide / 2, y - high / 2, FACE));
      places[name] = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, width: to.x - from.x, height: to.y - from.y };
    }
    onPlaces(places);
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
  /** What the tiny button and the badge are for now. */
  let meaning: Meaning = { full: false, copied: false };
  const works = (part: PartName) => {
    if (part === "stop") return isSitting();
    if (part === "save") return session.phase === "done";
    if (part === "button") return ["idle", "ready", "done"].includes(session.phase);
    return part !== "badge" || meaning.full;
  };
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
  const turn = (by: number) => {
    if (!by) return;
    controls.turn(by);
    stage.setFilm(controls.film);
    sound.play("notch");
    onFilm(controls.film);
    waited = 0;
    if (session.phase === "idle" || session.phase === "done") trial.start(photos.at(-1));
    wake();
  };
  const act = (part: PartName) => {
    if (!works(part)) return;
    if (part === "stop") leave();
    if (part === "save") save();
    if (part === "key") onKey();
    if (part === "badge") onBadge();
  };

  const hands = watchHands({
    canvas, signal, still, camera: stage.camera, layout, unlock: sound.unlock, works, turn, wake,
    press: (part) => {
      prepare();
      if (part === "button") return press();
      // The dial turns, and a badge that leads nowhere is only a badge.
      if (part === "dial" || (part === "badge" && !works(part))) return;
      controls.held = part;
      sound.play("key");
      wake();
    },
    release: (part, meant) => {
      if (part === "button") return release(meant);
      controls.held = null;
      if (meant) act(part);
      wake();
    },
    strip: () => (session.phase === "done" ? stage.strip : null),
    onSave: save,
  });

  // --- When nobody can be sitting there any more, the camera goes off.
  let hidden: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hidden);
    if (document.hidden) hidden = setTimeout(leave, AWAY);
  }, { signal });
  window.addEventListener("pagehide", leave, { signal });

  stage.setFilm(film);
  fit();
  let appeared = () => {};
  /** Resolves with the first picture. */
  const shown = new Promise<void>((done) => (appeared = done));
  const show = () => {
    warm = true;
    draw();
    appeared();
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

  return {
    shown,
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
    save: () => {
      sound.unlock();
      save();
    },
    /** Puts another film in. */
    setFilm: (next: number) => {
      sound.unlock();
      const all = FILMS.length;
      turn(((next - controls.film + 1.5 * all) % all) - all / 2);
    },
    /** What stands on the sign, and what the tiny button and the badge are for. */
    say: ({ text, ...now }: Say) => {
      meaning = now;
      stage.mean(now);
      stage.say(text);
      draw();
    },
    grab: hands.grab,
    fit,
    stop: () => {
      leave();
      sendAway();
      listeners.abort();
      stopListening();
      clearTimeout(hidden);
      clearTimeout(preparing);
      ready = FILMS.length;
      for (const observer of [sight, near]) observer.disconnect();
      cancelAnimationFrame(frame);
      stage.dispose();
    },
  };
};
export type BoothScene = ReturnType<typeof startScene>;
