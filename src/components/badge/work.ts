import { openCamera, troubleOf, type Picture, type Sitter, type Trouble } from "../booth/camera";
import { makeExposure, PLAIN } from "../booth/develop";
import { countDots, draw, MOST } from "./ink";
import { findPerson, readyFinder } from "./person";
import { cutOut, drawSitter, fadeOut, takePhoto } from "./photo";
import { drawGuide, drawHost, drawNobody } from "./portrait";
import { LONGEST, printFront, type Card, type Ink } from "./print";
import type { Phase } from "./words";

type Pen = CanvasRenderingContext2D;

/** Viphou's own card. */
export const HOST: Card = { host: true, name: "Viphou Chhun", line: "ABA Bank", role: "UXUI Designer", ink: "olive", strokes: [] };
/** The month, and a number that nobody else has today, more or less. */
export const makeCode = (now = new Date(), chance = Math.random()) =>
  `${String(now.getMonth() + 1).padStart(2, "0")}-${String(100 + Math.floor(chance * 900))}`;

/** A visitor's card stays for as long as the page is open, also on other pages. */
let kept: { card: Card; portrait: HTMLCanvasElement | null } | null = null;
export const forget = () => {
  kept = null;
};

/** Between two numbers when counting, and the line that blinks, in seconds. */
const BEAT = 0.85;
const BLINK = 0.53;
/** The live picture does not need more pictures than this in a second. */
const LIVE = 1 / 25;
/** The person has to be found in this time, in milliseconds, or the photo stays whole. */
export const PATIENCE = 12_000;

export type News = "count" | "shoot" | "change";
interface Parts {
  /** The picture on the card of Viphou. */
  viphou: CanvasImageSource;
  still: boolean;
  /** Something is different, for the page and for the picture. */
  tell: (news: News) => void;
}

const inTime = <T>(work: Promise<T>, long: number) =>
  Promise.race([work, new Promise<never>((_, fail) => setTimeout(() => fail(new Error("Too slow")), long))]);

/** What someone does to the card, from the first tap until it hangs again. */
export const makeWork = ({ viphou, still, tell }: Parts) => {
  let card: Card = kept?.card ?? HOST;
  let portrait = kept?.portrait ?? null;
  let phase: Phase = "hang";
  let trouble: Trouble | null = null;
  let count = 0;
  let sitter: Sitter | null = null;
  let writing = false;
  /** Counts the tries, so that a camera that comes too late is turned off. */
  let turns = 0;
  let clock = 0;
  let caret = true;
  let shown = 0;
  let stale = true;
  const exposure = makeExposure();

  const change = () => {
    stale = true;
    if (!card.host) kept = { card, portrait };
    tell("change");
  };
  const set = (next: Partial<Card>) => {
    card = { ...card, ...next };
    change();
  };
  const go = (next: Phase) => {
    phase = next;
    clock = 0;
    change();
  };
  const sendAway = () => {
    turns += 1;
    sitter?.close();
    sitter = null;
  };

  /** Cuts out whoever is in the photo. Without that it is simply the photo. */
  const finish = async (photo: HTMLCanvasElement) => {
    const turn = ++turns;
    portrait = fadeOut(photo);
    go("cutting");
    const found = await inTime(findPerson(photo), PATIENCE).then((mask) => cutOut(photo, mask)).catch(() => null);
    if (turn !== turns) return;
    portrait = found ?? portrait;
    // They may have hung it up in the meantime.
    if (phase === "cutting") go("edit");
    else change();
  };

  const shoot = () => {
    if (!sitter) return;
    const photo = takePhoto(sitter, exposure.light.hard);
    // One is enough: from here on nobody is looking.
    sendAway();
    tell("shoot");
    void finish(photo);
  };

  const paintPortrait = (pen: Pen, size: [number, number]) => {
    if (card.host) return drawHost(pen, size, viphou);
    if (sitter) {
      drawSitter(pen, sitter, size);
      return drawGuide(pen, size);
    }
    if (portrait) return pen.drawImage(portrait, 0, 0, ...size);
    drawNobody(pen, size, "#d8dad2");
  };

  return {
    get card() {
      return card;
    },
    get phase() {
      return phase;
    },
    get trouble() {
      return trouble;
    },
    get count() {
      return count;
    },
    get photographed() {
      return !!portrait;
    },
    /** Whether the camera shows someone now, for the shape around their head. */
    get live() {
      return !!sitter;
    },
    begin: () => {
      if (phase !== "hang") return;
      if (card.host) card = kept?.card ?? { host: false, name: "", line: makeCode(), ink: "olive", strokes: [] };
      trouble = null;
      go("edit");
    },
    /** Hangs it up. A card with nothing on it was never made. */
    done: () => {
      if (phase !== "cutting") sendAway();
      writing = false;
      if (!card.host && !card.name.trim() && !portrait && !card.strokes.length) {
        card = HOST;
        kept = null;
      }
      go("hang");
    },
    setName: (name: string) => set({ name: name.slice(0, LONGEST) }),
    setInk: (ink: Ink) => set({ ink }),
    clear: () => set({ strokes: [] }),
    penDown: (x: number, y: number) => {
      if (phase !== "edit" || countDots(card.strokes) >= MOST) return;
      writing = true;
      set({ strokes: [...card.strokes, draw([], x, y, 0)] });
    },
    penMove: (x: number, y: number, seconds: number) => {
      const last = card.strokes[card.strokes.length - 1];
      if (!writing || !last || countDots(card.strokes) >= MOST) return;
      const longer = draw(last, x, y, seconds);
      if (longer !== last) set({ strokes: [...card.strokes.slice(0, -1), longer] });
    },
    penUp: () => {
      writing = false;
    },
    /** Only ever after a press. */
    askCamera: async () => {
      if (phase !== "edit") return;
      const turn = ++turns;
      trouble = null;
      go("asking");
      // It is large, so it comes while they still look for a good smile.
      readyFinder().catch(() => {});
      try {
        const next = await openCamera(() => {
          sendAway();
          trouble = "busy";
          go("edit");
        });
        if (turn !== turns) return next.close();
        sitter = next;
        exposure.restart();
        go("posing");
      } catch (error) {
        if (turn !== turns) return;
        trouble = troubleOf(error);
        go("edit");
      }
    },
    /** Three, two, one. */
    countDown: () => {
      if (phase !== "posing") return;
      count = 3;
      go("counting");
      tell("count");
    },
    leaveCamera: () => {
      if (phase !== "asking" && phase !== "posing" && phase !== "counting") return;
      sendAway();
      go("edit");
    },
    /** A picture that they already have. */
    useFile: async (file: Blob) => {
      if (phase === "asking" || phase === "posing") {
        sendAway();
        go("edit");
      }
      if (phase !== "edit") return;
      const address = URL.createObjectURL(file);
      try {
        const picture = new Image();
        picture.src = address;
        await picture.decode();
        const source = document.createElement("canvas");
        const small = Math.min(1600 / Math.max(picture.naturalWidth, picture.naturalHeight), 1);
        [source.width, source.height] = [picture.naturalWidth * small, picture.naturalHeight * small].map(Math.round);
        source.getContext("2d")?.drawImage(picture, 0, 0, source.width, source.height);
        const given: Picture = { source, mirrored: false, raw: false, size: () => [source.width, source.height] };
        trouble = null;
        await finish(takePhoto(given, PLAIN));
      } catch {
        // Not a picture after all: everything stays as it was.
      } finally {
        URL.revokeObjectURL(address);
      }
    },
    /** Whether something on the card moves by itself. */
    get busy() {
      return !!sitter || phase === "counting" || (phase === "edit" && !still);
    },
    step: (seconds: number, now: number) => {
      clock += seconds;
      if (sitter) {
        exposure.follow(sitter, seconds, now);
        shown += seconds;
        if (shown >= LIVE) {
          shown = 0;
          stale = true;
        }
      }
      if (phase === "counting" && clock >= BEAT) {
        clock = 0;
        count -= 1;
        if (count > 0) {
          change();
          tell("count");
        } else shoot();
      }
      if (phase === "edit" && !still && clock >= BLINK) {
        clock = 0;
        caret = !caret;
        stale = true;
      }
    },
    /** Whether it looks different from when it was last painted. */
    get stale() {
      return stale;
    },
    paint: (pen: Pen, field: "name" | null) => {
      stale = false;
      printFront(pen, card, paintPortrait, {
        field: field ?? (phase === "edit" && !card.strokes.length ? "sign" : null),
        caret: caret || still,
      });
    },
    stop: sendAway,
  };
};
export type Work = ReturnType<typeof makeWork>;
