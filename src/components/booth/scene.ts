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
import { SHOTS, SIZES, type LayoutName } from "./parts";
import { Stack } from "./stack";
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
/** Where the parts are that can be used now; `strips` is the tray, when there are several. */
export type Places = Partial<Record<PartName | "strips", Place>>;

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
  /** It is a page of its own. */
  alone?: boolean;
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
  /** The strip on this paper to take home, once it is made. */
  onPrinted: (slot: number, strip: Promise<HTMLCanvasElement>) => void;
  /** What is in the tray, the one in front first, and where the eye goes; see `Moment` in `words`. */
  onView: (strips: number, stop: 0 | 1 | null) => void;
  /** Another strip came to the front. */
  onPick: () => void;
  /** Someone wants to keep these, from old to new. */
  onSave: (slots: number[]) => void;
  /** Someone pressed the tiny button, or the name of the maker. */
  onKey: () => void;
  onMaker: () => void;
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

/** The four photos of one strip. */
interface Roll {
  photos: Photo[];
  film: number;
  /** So long ago it changed, or null when it is a file already. */
  changed: number | null;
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
/** The big button does not stop what it has only just begun, in milliseconds. */
const TWICE = 500;
/** How far ahead a push of the finger counts, in seconds. */
const THROW = 0.18;
/** So much of the way is enough to go on to the other half. */
const ENOUGH = 0.12;
/** How far the view gives way beyond its ends. */
const STIFF = 0.22;
/** How white the picture turns when it flashes; softer for those who asked. */
const VEIL = { quick: 0.6, still: 0.35 };

export const startScene = ({
  canvas, veil, files, layout, alone = false, still, sound, spare, onPhase, onTrouble, onPlaces, onFilm, onPrinted, onView, onPick, onSave, onKey, onMaker, film,
}: Parts) => {
  const session = new Session(still);
  const controls = new Controls(film, still);
  const evening = new Evening(isNight(), still);
  const stage = makeStage(canvas, files, layout, alone);
  const listeners = new AbortController();
  const { signal } = listeners;
  const stack = new Stack(still);
  const rolls: Roll[] = [];
  const tall = layout === "tall";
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

  // --- The strips. Each keeps its own film; the dial changes the one in front.
  const front = () => (stack.front === null ? null : rolls[stack.front]);
  const drawStrip = (slot: number) =>
    stage.printStrip(slot, (pen, shot) => {
      const photo = rolls[slot].photos[shot];
      if (photo) pen.drawImage(photo.paper, 0, 0, frames[shot].width, frames[shot].height);
    });
  const develop = (photo: Photo, film: number, shot: number) => {
    photo.film = film;
    photo.paper = printOn(FILMS[film], photo.small, photo.light, shot + 1);
  };
  /** The next photo that is not yet on the film of its strip. */
  const stale = () => {
    for (const slot of stack.order) {
      const { photos, film } = rolls[slot];
      const shot = photos.findIndex((photo) => photo.film !== film);
      if (shot >= 0) return { slot, shot };
    }
    return null;
  };
  const developNext = ({ slot, shot }: { slot: number; shot: number }) => {
    develop(rolls[slot].photos[shot], rolls[slot].film, shot);
    rolls[slot].changed = 0;
  };
  /** Whether the strips can be taken: none of them is still being printed. */
  const isOpen = () => stack.order.length > 0 && session.phase !== "printing";
  const handOver = (slot: number) => {
    const { photos, film, changed } = rolls[slot];
    if (changed === null || !isOpen()) return;
    rolls[slot].changed = null;
    onPrinted(slot, makeKeepsake(FILMS[film], [...photos]));
  };
  /** One photo at a time, so that the dial keeps turning smoothly. */
  const redevelop = (seconds: number) => {
    const old = stale();
    if (old) {
      developNext(old);
      drawStrip(old.slot);
      return;
    }
    for (const slot of stack.order) {
      const roll = rolls[slot];
      if (roll.changed !== null && (roll.changed += seconds) >= SETTLED) handOver(slot);
    }
  };
  /** Everything that is still to do, at once. */
  const finishStrips = () => {
    const done = new Set<number>();
    for (let old = stale(); old; old = stale()) {
      developNext(old);
      done.add(old.slot);
    }
    done.forEach(drawStrip);
  };
  const save = (all = false) => {
    if (!isOpen()) return;
    finishStrips();
    // From old to new, which is from the left to the right.
    const slots = all ? stack.byAge : [stack.front!];
    slots.forEach(handOver);
    onSave(slots);
  };
  /** The four photos go on a paper of their own. */
  const printRoll = () => {
    const slot = stack.add();
    rolls[slot] = { photos, film: controls.film, changed: 0 };
    photos = [];
    finishStrips();
    drawStrip(slot);
  };

  // --- What the eye sees. On phones that is the camera or the tray, and each has a dial.
  /** The film for the next photos, while the other dial shows that of a strip. */
  let loaded = film;
  const dialTo = (next: number) => {
    if (next === controls.film) return;
    controls.turnTo(next);
    stage.setFilm(next);
    onFilm(next);
  };
  const pick = (slot: number) => {
    if (!isOpen()) return;
    if (slot === stack.front) return save();
    stack.pick(slot);
    sound.play("slide");
    dialTo(rolls[slot].film);
    onPick();
    tell([]);
    wake();
  };
  let stop = 0;
  /** The eye went to the other half of the machine. */
  const arrive = () => {
    if (!tall || stop === session.stop) return;
    stop = session.stop;
    if (stop === 1) {
      // Nobody can see themselves from down there.
      if (session.phase === "ready") leave();
      loaded = controls.film;
      const roll = front();
      if (roll) dialTo(roll.film);
    } else dialTo(loaded);
  };
  let full = false;
  /** Whether there is another half to go to now. */
  const canLook = () =>
    tall && !["asking", "posing"].includes(session.phase) && !(session.phase === "printing" && photos.length) &&
    (alone || full || stack.order.length > 0);
  let began = 0;
  const drag = {
    // Where the page can scroll, it only stays for what is really there.
    may: (down: number) => canLook() && (alone || full || down < 0 === (session.stop === 0)),
    start: () => (began = session.focus),
    move: (down: number) => {
      const to = began - down / stage.travel();
      const inside = Math.min(Math.max(to, 0), 1);
      session.drag(inside + (to - inside) * STIFF);
      wake();
    },
    end: (speed: number) => {
      const push = -speed / stage.travel();
      const far = session.focus + push * THROW - session.stop;
      session.go(Math.abs(far) > ENOUGH && far < 0 === (session.stop === 1) ? 1 - session.stop : session.stop, push);
      tell([]);
      wake();
    },
  };
  const lookAway = () => {
    if (!canLook()) return;
    session.go(1 - session.stop);
    tell([]);
    wake();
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

  let pressed = 0;
  const begin = async () => {
    // The same button stops it, but not with the second half of a double tap.
    if (session.phase === "asking" || session.phase === "posing") {
      if (performance.now() - pressed > TWICE) leave();
      return;
    }
    pressed = performance.now();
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
    develop(photo, controls.film, photos.length - 1);
    // It stays on the glass for a moment, so that everyone sees what it became.
    stage.showLive(still);
    // Four are enough: from here on nobody is looking.
    if (photos.length < SHOTS) return;
    sendAway();
    stack.makeRoom();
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
        printRoll();
        sound.play("print");
      }
      if (one === "land") sound.play("land");
      if (one === "done") {
        stage.showLive(null);
        stack.land();
      }
    }
    arrive();
    const now = [session.phase, session.taken, session.stop, ...stack.order].join();
    if (now === told) return;
    told = now;
    controls.light(session.phase, isOpen() ? stack.order.length : 0);
    place();
    onView(stack.order.length, tall ? (session.stop as 0 | 1) : null);
    onPhase(session.phase, session.taken);
  };

  const draw = () => {
    if (!warm) return;
    veil.style.opacity = String(session.flash * (still ? VEIL.still : VEIL.quick));
    const { pressed, flash, focus, live, lamps, count } = session;
    stage.draw({ pressed, flash, focus, live: Math.max(live, trial.shown), papers: stack.papers, lamps, count, lean: hands.lean, panel: controls }, evening);
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    const seconds = Math.min(Math.max((time - last) / 1000, 0), STEP);
    last = time;
    const news = session.step(seconds);
    stack.follow(session.strip, session.tilt);
    tell(news);
    stack.step(seconds);
    evening.step(seconds);
    hands.follow(seconds);
    controls.step(seconds);
    redevelop(seconds);
    if (trial.step(seconds) && !isSitting()) stage.showLive(null);
    if (sitter) stage.setLight(exposure.follow(sitter, seconds, time));
    if (session.phase === "ready" && (waited += seconds) > PATIENCE) leave();
    if (seen) draw();
    const resting = session.resting && evening.resting && hands.resting && controls.resting && trial.resting && stack.resting &&
      !stack.order.some((slot) => rolls[slot].changed !== null) && !stale();
    frame = resting ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || signal.aborted) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Tells the page where everything is, seen from the stop that the eye goes to. */
  const place = () => {
    stage.look(session.stop);
    const places: Places = {};
    const { tray, mouth } = SIZES[layout];
    const several = { name: "strips" as const, area: [tray[0], tray[1], ...mouth], stops: isOpen() && stack.order.length > 1 ? [0, 1] : [] };
    for (const { name, area: [x, y, wide, high], stops } of [...spotsOf(layout, alone), several]) {
      if (!stops.includes(session.stop)) continue;
      if (name === "look" && !canLook()) continue;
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
  const works = (part: PartName) => {
    if (part === "save") return isOpen();
    if (part === "all") return isOpen() && stack.order.length > 1;
    if (part === "look") return canLook();
    if (part === "button") return session.phase !== "printing";
    return true;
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
    const roll = front();
    // The other dial is for the next photos, and leaves the strips alone.
    if (roll && !isSitting() && (!tall || session.stop === 1)) roll.film = controls.film;
    sound.play("notch");
    onFilm(controls.film);
    waited = 0;
    if (session.phase === "idle" || session.phase === "done") trial.start(front()?.photos.at(-1));
    wake();
  };
  const act = (part: PartName) => {
    if (!works(part)) return;
    if (part === "save") save();
    if (part === "all") save(true);
    if (part === "look") lookAway();
    if (part === "key") onKey();
    if (part === "maker") onMaker();
  };

  const hands = watchHands({
    canvas, signal, still, camera: stage.camera, layout, alone, unlock: sound.unlock, works, turn, wake,
    press: (part) => {
      prepare();
      if (part === "button") return press();
      // The dial turns, and the name is only paint.
      if (part === "dial" || part === "maker" || part === "look") return;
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
    strips: () => (isOpen() ? stack.order.map((slot) => ({ slot, thing: stage.strips[slot] })) : []),
    onStrip: pick,
    drag,
  });

  // Whoever has a wheel and a narrow window can use that, where no page scrolls.
  canvas.addEventListener("wheel", ({ deltaY }) => {
    if ((alone || full) && canLook() && deltaY > 0 === (session.stop === 0)) lookAway();
  }, { signal, passive: true });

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
    save: (all = false) => {
      sound.unlock();
      save(all);
    },
    /** The other half of the machine, and the strip at the very back. */
    lookAway,
    pickNext: () => stack.order.length > 1 && pick(stack.order.at(-1)!),
    /** Puts another film in. */
    setFilm: (next: number) => {
      sound.unlock();
      const all = FILMS.length;
      turn(((next - controls.film + 1.5 * all) % all) - all / 2);
    },
    /** What stands on the sign, and what the tiny button is for. */
    say: ({ text, ...now }: Say) => {
      stage.mean(now);
      if (full !== now.full) {
        full = now.full;
        place();
      }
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
