import type RAPIER from "@dimforge/rapier3d-compat";
import { isNight, onNight } from "../../theme/night";
import { makeBody } from "../badge/body";
import { makeHands } from "../badge/hands";
import { drawHost } from "../badge/portrait";
import { printBack, printFront } from "../badge/print";
import { TALL, type Spot } from "../badge/view";
import type { Box } from "../badge/sizes";
import type { Sound } from "../badge/sound";
import { makeStage } from "../badge/stage";
import { HOST } from "../badge/work";
import { Evening } from "../shared/evening";
import { soundRuns } from "../shared/pageSound";
import { makeRun } from "./run";
import { SPILL } from "./spill";
import { between, edgesOf, spotsIn, type Spots } from "./spots";

/** The circle of light on the wall is wider here: there is a whole window. */
const POOL = 8.6;
/** Seen from close by or far away, the card falls in from this far outside. */
const OUTSIDE = 0.6;
/** Narrower than this, in pixels, a card has only room for the choices. */
const SMALL = 200;
/** Lower than this it has landed. */
const LANDED = 0.5;
/** It meets the wall at least this hard then, from 0 to 1, for the ear. */
const THUD = 0.8;
/** Above the choices on the back. */
export const QUESTION = "Let’s talk";

interface Parts {
  canvas: HTMLCanvasElement;
  /** The room that the page left for the card. */
  place: HTMLElement;
  engine: typeof RAPIER;
  viphou: CanvasImageSource;
  sound: Sound;
  still: boolean;
  /** Whether the opening is played, or the card is simply there. */
  playing: boolean;
  /** Whether it will be dark by the time that anything is seen. */
  night: boolean;
  /** What the bar above and the buttons below cover of the window. */
  free: () => { top: number; bottom: number };
  /** The rest of the page may come. */
  onWords: () => void;
  onTap: () => void;
  /** Where the card is while its back is shown. */
  onBox: (box: Box) => void;
}

export const startOpening = ({
  canvas, place, engine, viphou, sound, still, playing, night, free, onWords, onTap, onBox,
}: Parts) => {
  const stage = makeStage(canvas, { radius: POOL });
  const body = makeBody(engine, still);
  const listeners = new AbortController();
  const { signal } = listeners;
  let evening = new Evening(night, still);
  let spots: Spots;
  let eye: Spot;
  let [seen, warm, there, over] = [true, false, still, false];
  /** The hardest knock of the fall so far, or nothing once it has landed. */
  let hardest: number | null = playing ? 0 : null;
  /** Nothing is on the wall yet, not even light. */
  let empty = true;

  const drop = () => {
    // From just above the picture, whichever part of the room that shows.
    const high = (eye.y + (TALL * eye.unit) / 2) / eye.unit + OUTSIDE;
    if (!still) body.drop(Math.max(high, 8));
    there = true;
    stage.clear(false);
    wake();
  };
  let finished = () => {};
  const finish = new Promise<void>((done) => (finished = done));
  const run = makeRun((news) => {
    if (news === "drop") drop();
    if (news === "words") onWords();
    if (news === "there") finished();
  });

  const draw = () => {
    if (!warm || empty) return;
    stage.draw(body, { dark: evening.dark, lamp: evening.lamp * (playing ? run.lamp : 1) });
  };
  const look = () => {
    eye = playing ? between(spots.hang, spots.close, run.close) : spots.hang;
    stage.view.look(eye);
  };

  let frame = 0;
  let last = 0;
  const tick = (time: number) => {
    // A picture that took long must not swallow a part of the opening.
    const seconds = Math.min(Math.max((time - last) / 1000, 0), 1 / 20);
    last = time;
    evening.step(seconds);
    const opening = playing && run.phase !== "there";
    if (opening) {
      run.step(seconds, there && body.card.at.y < LANDED);
      look();
    }
    if (there) {
      const knocks = body.step(seconds);
      if (hardest !== null) {
        hardest = Math.max(hardest, ...knocks);
        if (body.card.at.y < LANDED) {
          if (hardest < THUD / 2) knocks.push(THUD);
          hardest = null;
        }
      }
      // Without a press many browsers are silent, and would play it all later on.
      if (soundRuns()) for (const knock of knocks) sound.play("knock", knock);
    }
    draw();
    const moving = opening || (there && !body.resting) || !evening.resting;
    frame = moving && seen ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (frame || signal.aborted || !warm || empty) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const fit = () => {
    const { clientWidth: width, clientHeight: tall } = canvas;
    if (!width || !tall) return;
    const height = Math.round(tall / (1 + SPILL));
    const [room, picture] = [place.getBoundingClientRect(), canvas.getBoundingClientRect()];
    const left = { x: room.x - picture.x, y: room.y - picture.y, width: room.width, height: room.height };
    spots = spotsIn([width, height], left, free());
    stage.fit(width, height, spots, tall - height);
    const box = edgesOf(spots.show);
    onBox(box);
    stage.back.paint((pen) => printBack(pen, HOST, QUESTION, box.width < SMALL));
    if (over) body.show(stage.view.place, "over");
    look();
    draw();
    wake();
  };

  const { letGo } = makeHands({
    canvas, body, sound, still, signal, wake,
    view: () => stage.view,
    free: () => there && !over && (!playing || run.phase === "there"),
    onTap: () => {
      if (!over) onTap();
    },
  });

  // Getting ready is done in the same picture, and nobody should see that.
  canvas.style.opacity = "0";
  fit();
  stage.front.paint((pen) => printFront(pen, HOST, (sheet, size) => drawHost(sheet, size, viphou)));

  const show = () => {
    warm = true;
    draw();
    wake();
  };
  const ready = new Promise<void>((done) => {
    const begin = () => {
      show();
      done();
    };
    // While it is played nothing else may hold up the picture.
    stage.warm(night, begin, playing ? finish : undefined).catch(() => !signal.aborted && begin());
  });

  const sizing = new ResizeObserver(fit);
  sizing.observe(canvas);
  sizing.observe(place);
  const sight = new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1].isIntersecting;
    if (!seen) return;
    draw();
    wake();
  });
  sight.observe(canvas);
  const stopListening = onNight(() => {
    evening.turn(isNight());
    draw();
    wake();
  });

  /** From here on it is seen: first only the wall. */
  const reveal = () => {
    if (!empty) return;
    empty = false;
    stage.clear(!there);
    canvas.style.removeProperty("opacity");
  };

  return {
    /** Once it can be drawn without a hitch. */
    ready,
    /** The room is dark by now, or it is day and stays so. */
    begin: () => {
      evening = new Evening(isNight(), still);
      reveal();
      if (playing) run.begin(isNight());
      else if (!there) drop();
      wake();
    },
    hurry: () => {
      if (!playing || run.phase === "there") return;
      reveal();
      run.hurry();
      wake();
    },
    /** Turns the card over in the hand, or hangs it back. */
    turn: (back: boolean) => {
      if (over === back) return;
      over = back;
      letGo();
      delete canvas.dataset.over;
      body.show(back ? stage.view.place : null, back ? "over" : null);
      sound.unlock();
      sound.play(back ? "grab" : "reel");
      wake();
    },
    stop: () => {
      letGo();
      listeners.abort();
      stopListening();
      sizing.disconnect();
      sight.disconnect();
      cancelAnimationFrame(frame);
      body.dispose();
      stage.dispose();
    },
  };
};
export type Opening = ReturnType<typeof startOpening>;
