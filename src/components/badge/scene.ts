import type RAPIER from "@dimforge/rapier3d-compat";
import { Vector3 } from "three";
import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import { lightMain } from "../shared/mainPiece";
import { makeBody } from "./body";
import { makeHands } from "./hands";
import { printBack, type Ink } from "./print";
import { onCard, PLACES, UNIT, type Box, type Field } from "./sizes";
import type { Sound } from "./sound";
import { makeStage } from "./stage";
import type { Moment, Phase } from "./words";
import { makeWork } from "./work";

/** What the page has to know. */
export interface State extends Omit<Moment, "saved"> {
  ink: Ink;
  signed: boolean;
  photographed: boolean;
}
export type Boxes = Record<Field, Box>;

interface Parts {
  canvas: HTMLCanvasElement;
  /** A white sheet over the picture, for the flash. */
  veil: HTMLElement;
  engine: typeof RAPIER;
  /** The picture on the card of Viphou. */
  viphou: CanvasImageSource;
  sound: Sound;
  still: boolean;
  onState: (state: State) => void;
  /** Where the parts of the card are while someone works on it. */
  onBoxes: (boxes: Boxes) => void;
  /** A finished card, as a flat picture. */
  onPicture: (picture: HTMLCanvasElement) => void;
}

/** A tab may be out of sight for so long before the camera goes off, in milliseconds. */
export const AWAY = 20_000;
/** The card has dropped, or come to hand, so long after it is first seen, in milliseconds. */
const FALL = 1900;
const FLASH = { quick: 0.85, still: 0.4 };
/** How much of the card has to be seen before it falls in. */
const ARRIVED = 0.35;

export const startScene = ({ canvas, veil, engine, viphou, sound, still, onState, onBoxes, onPicture }: Parts) => {
  const stage = makeStage(canvas);
  const body = makeBody(engine, still);
  const evening = new Evening(isNight(), still);
  const listeners = new AbortController();
  const { signal } = listeners;
  let field: "name" | null = null;
  let [seen, arrived, warm] = [false, still, false];
  let flash = 0;
  /** The new print waits until nobody sees the front. */
  let turning = false;
  let told = "";

  const tellState = () => {
    const { card, phase, count, trouble, photographed } = work;
    const state: State = {
      phase, count, trouble, photographed,
      host: card.host, name: card.host ? "" : card.name, ink: card.ink, signed: card.strokes.length > 0,
    };
    const now = JSON.stringify(state);
    if (now === told) return;
    told = now;
    onState(state);
  };
  const work = makeWork({
    viphou, still,
    tell: (news) => {
      if (news === "count") sound.play("count");
      if (news === "shoot") {
        sound.play("shoot");
        flash = 1;
      }
      tellState();
      wake();
    },
  });
  /** The card is large and still, for as long as someone works on it. */
  const inHand = (phase: Phase = work.phase) => phase !== "hang";

  let backInk = "";
  const paint = () => {
    if (turning) {
      const away = new Vector3(0, 0, 1).applyQuaternion(body.card.turn).z < 0;
      if (!away && !body.resting) return;
      turning = false;
    }
    if (backInk !== work.card.ink) {
      backInk = work.card.ink;
      stage.back.paint((pen) => printBack(pen, work.card));
    }
    if (work.stale) stage.front.paint((pen) => work.paint(pen, field));
  };
  const draw = () => {
    if (!warm) return;
    veil.style.opacity = String(flash * (still ? FLASH.still : FLASH.quick));
    stage.draw(body, evening);
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    const seconds = Math.min(Math.max((time - last) / 1000, 0), 0.1);
    last = time;
    work.step(seconds, time);
    evening.step(seconds);
    flash = flash < 0.01 ? 0 : flash * Math.exp(-7 * seconds);
    if (arrived) for (const knock of body.step(seconds)) sound.play("knock", knock);
    paint();
    if (seen) draw();
    const moving = arrived && !body.resting;
    const resting = !moving && evening.resting && !work.busy && !work.stale && !flash;
    // Nobody looks, so nothing has to move, unless the camera is on.
    frame = resting || (!seen && !work.live) ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || signal.aborted || !warm) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    stage.fit(width, height);
    const { boxOf } = stage.view;
    onBoxes({ name: boxOf(PLACES.name), sign: boxOf(PLACES.sign), photo: boxOf(PLACES.photo) });
    if (inHand()) body.show(stage.view.place);
    draw();
    wake();
  };

  // --- From the wall to the hand, and back.
  const begin = () => {
    if (inHand()) return;
    const swap = work.card.host;
    turning = swap && !still;
    work.begin();
    body.show(stage.view.place, swap ? "around" : null);
    sound.play("grab");
    wake();
  };
  const done = () => {
    if (!inHand()) return;
    field = null;
    work.done();
    turning = false;
    body.show(null);
    sound.play("reel");
    if (!work.card.host) {
      stage.front.paint((pen) => work.paint(pen, null));
      onPicture(stage.photograph());
      draw();
    }
    wake();
  };

  const { at, letGo } = makeHands({
    canvas, body, sound, still, signal, wake,
    view: () => stage.view,
    free: () => !inHand(),
    onTap: begin,
  });

  // --- The pen, on the line of the card.
  let wrote = 0;
  const pen = (kind: "down" | "move" | "up", event: { clientX: number; clientY: number }) => {
    if (kind === "up") return work.penUp();
    const [x, y] = at(event);
    const { x: midX, y: midY, z } = stage.view.place;
    const point = stage.view.at(x, y, z);
    const [left, top] = onCard(point.x - midX, point.y - midY);
    const now = performance.now();
    if (kind === "down") {
      sound.unlock();
      sound.play("write");
      work.penDown(left, top);
    } else {
      const { sign } = PLACES;
      // The line ends at the edge of its place, a little beyond the words.
      const inside = left > 0 && left < sign.x * 2 + sign.width && top > sign.y - UNIT * 0.1 && top < sign.y + sign.height + UNIT * 0.2;
      if (inside) work.penMove(left, top, (now - wrote) / 1000);
    }
    wrote = now;
    wake();
  };

  // --- When nobody can be sitting there any more, the camera goes off.
  let hidden: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener("visibilitychange", () => {
    clearTimeout(hidden);
    if (document.hidden) hidden = setTimeout(work.leaveCamera, AWAY);
  }, { signal });
  window.addEventListener("pagehide", work.leaveCamera, { signal });

  if (!still) body.drop();
  fit();
  paint();
  tellState();
  let calm = () => {};
  const falling = new Promise<void>((done) => (calm = done));
  let appeared = () => {};
  /** Resolves with the first picture. */
  const shown = new Promise<void>((done) => (appeared = done));
  const show = () => {
    if (!warm) setTimeout(calm, FALL);
    warm = true;
    draw();
    wake();
    appeared();
  };
  // The light of the other hours can wait until the card has come down.
  stage.warm(isNight(), show, falling).catch(() => {
    if (!signal.aborted) show();
  });
  const sizing = new ResizeObserver(fit);
  sizing.observe(canvas);
  const sight = new IntersectionObserver((entries) => {
    const { isIntersecting, intersectionRatio } = entries[entries.length - 1];
    seen = isIntersecting;
    if (intersectionRatio >= ARRIVED) arrived = true;
    if (!seen) return;
    draw();
    wake();
  }, { threshold: [0, ARRIVED] });
  sight.observe(canvas);
  const near = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) work.leaveCamera();
  }, { rootMargin: "50% 0px" });
  near.observe(canvas);
  const relight = () => {
    draw();
    wake();
  };
  const stopListening = onNight(() => {
    evening.turn(isNight());
    relight();
  });
  const stopLight = lightMain(canvas, evening, relight);

  const press = <Args extends unknown[]>(act: (...args: Args) => unknown) => (...args: Args) => {
    sound.unlock();
    void act(...args);
    wake();
  };
  return {
    shown,
    begin: press(begin),
    done: press(done),
    pen,
    setName: press(work.setName),
    setInk: press(work.setInk),
    clear: press(work.clear),
    camera: press(work.askCamera),
    shoot: press(work.countDown),
    leaveCamera: press(work.leaveCamera),
    useFile: press(work.useFile),
    /** Whether the name is being typed, for the line in the text. */
    typing: (on: boolean) => {
      field = on ? "name" : null;
      if (warm) stage.front.paint((sheet) => work.paint(sheet, field));
      wake();
    },
    stop: () => {
      letGo();
      work.stop();
      listeners.abort();
      stopListening();
      stopLight();
      clearTimeout(hidden);
      for (const observer of [sizing, sight, near]) observer.disconnect();
      cancelAnimationFrame(frame);
      body.dispose();
      stage.dispose();
    },
  };
};
export type Badge = ReturnType<typeof startScene>;
