import { Raycaster, Vector2, Vector3 } from "three";
import type { RecordInfo } from "../../data/records.data";
import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import { lightMain } from "../shared/mainPiece";
import { isOver, PARKED } from "./arm";
import { between, PEEK, Row, rowPose } from "./row";
import deck from "./deck.json";
import { KEYS, makeHands, onHeight, type Key, type Thing } from "./hands";
import { Machine, type Speed } from "./machine";
import type { Files } from "./model";
import { RISE, Shelf, SLEEVE } from "./shelf";
import type { Sound } from "./sound";
import { makeStage } from "./stage";

export interface Status {
  /** The record on the platter, or on its way there. */
  record: number | null;
  on: boolean;
  speed: Speed;
  /** Its song could not be loaded. */
  failed: boolean;
  /** Which record the row opened at, while someone looks through them. */
  browsing: number | null;
}

/** What is being pointed at, in pixels from the corner of the picture. */
export interface Pointed {
  thing: Thing;
  x: number;
  y: number;
}

interface Parts {
  canvas: HTMLCanvasElement;
  files: Files;
  records: RecordInfo[];
  /** Without motion, things are simply where they end up. */
  still: boolean;
  sound: Sound;
  volume: number;
  /** Room for words above and below the picture, in pixels. */
  spare: (width: number) => { above: number; below: number };
  onStatus: (status: Status) => void;
  onPoint: (pointed: Pointed | null) => void;
  onVolume: (volume: number) => void;
}

/** A press that moves less than this, in pixels, is a tap. */
const NUDGE = 6;
/** Held longer than this, in milliseconds, it is not a tap either. */
const TAP = 280;
/** After this long without a move, a hand holds the record still. */
const HELD = 45;
/** How high a record is carried over the table. */
const CARRY = 1.7;
/** How close to the spindle it must be let go. */
const CATCH = 2.2;
/** What the sound says right after a jump is still about the old place. */
const STALE = 200;

/** The longest step that is worked out at once, in seconds. */
const STEP = 0.05;

const spin = (from: number, to: number) => {
  const turn = to - from;
  return Math.atan2(Math.sin(turn), Math.cos(turn));
};

export const startScene = ({
  canvas, files, records, still, sound, volume, spare, onStatus, onPoint, onVolume,
}: Parts) => {
  const machine = new Machine();
  const stage = makeStage(canvas, files, records, () => wake());
  const hands = makeHands(stage.arm);
  const row = new Row(records.length);
  const evening = new Evening(isNight(), still);
  let browsing: number | null = null;
  let shelf: Shelf | null = null;
  let layout: ReturnType<typeof stage.fit>;
  let power = 0;
  const pressed: Record<Key, number> = { start: 0, back: 0, next: 0 };
  let knob = 1;
  let shown: Status = { record: null, on: false, speed: 33, failed: false, browsing: null };
  let failed = false;
  /** The record should play as soon as it lies on the platter. */
  let eager = false;
  let jumped = 0;

  const isOn = () => machine.on || (eager && shelf?.chosen !== null);
  const report = () => {
    const now: Status = {
      record: shelf?.chosen ?? null, on: isOn(),
      speed: machine.speed, failed, browsing,
    };
    if ((Object.keys(now) as (keyof Status)[]).every((key) => now[key] === shown[key])) return;
    onStatus((shown = now));
  };
  let warm = false;
  const draw = () => {
    if (shelf && warm) stage.draw({ machine, shelf, row, volume, on: isOn(), power, pressed, knob, dark: evening.dark, lamp: evening.lamp });
  };

  const land = (i: number) => {
    machine.put(i, undefined, shelf?.flights[i].turn);
    failed = false;
    sound.use(null);
    sound.load(records[i]).then(
      (song) => {
        // Someone may have changed the record meanwhile.
        if (machine.record !== i) return;
        const part = machine.part;
        machine.length = song.seconds;
        machine.seconds = part * song.seconds;
        sound.use(song);
        sound.seek(machine.seconds);
        jumped = performance.now();
      },
      () => {
        if (machine.record !== i) return;
        failed = true;
        machine.park();
        wake();
      }
    );
    if (eager) machine.play();
    eager = false;
  };

  const clear = () => !isOver(machine.swing);
  /** Moves everything on by so many seconds. */
  const advance = (seconds: number, quiet = false) => {
    if (!shelf) return;
    row.step(seconds);
    const news = shelf.step(seconds, clear(), (i) => shelf?.flights[i].aside || row.way(i) < 0.6);
    for (const i of news.left) {
      if (machine.record === i) {
        // It leaves the platter still turning.
        shelf.flights[i].turn = machine.disc.turn;
        shelf.flights[i].spin = machine.disc.rate * 3.5;
        machine.put(null);
        sound.use(null);
      }
    }
    if (!quiet) {
      if (news.landed.length) sound.noise("land");
    }
    for (const i of news.landed) land(i);
    for (const event of machine.step(seconds)) {
      if (event === "drop") {
        sound.seek(machine.seconds);
        jumped = performance.now();
      }
      // The whole crate, over and over.
      if (event === "end" && shelf.chosen !== null) choose(neighbour(1));
      if (quiet) continue;
      if (event === "drop" || event === "lift" || event === "park") sound.noise(event);
      if (event === "start" || event === "brake") sound.noise("switch");
    }
    sound.turn(machine.rate, machine.playing);
    const near = 1 - Math.exp(-9 * seconds);
    power += ((machine.running ? 1 : 0) - power) * near;
    if (Math.abs(power - (machine.running ? 1 : 0)) < 0.004) power = machine.running ? 1 : 0;
    const side = machine.speed === 33 ? 1 : -1;
    knob += (side - knob) * Math.min(near * 1.6, 1);
    if (Math.abs(side - knob) < 0.004) knob = side;
    for (const key of KEYS) {
      const down = holding?.thing.kind === key ? 1 : 0;
      pressed[key] += (down - pressed[key]) * Math.min(near * 3, 1);
      if (Math.abs(down - pressed[key]) < 0.01) pressed[key] = down;
    }
  };
  const settled = () =>
    evening.resting && machine.resting && !shelf?.moving && !row.moving && !holding && power === 0 &&
    Math.abs(knob) === 1 && KEYS.every((key) => pressed[key] === 0);

  let frame = 0;
  let last = 0;
  let seen = false;
  // Pictures stop in a hidden tab, but the next record must still come.
  let waiting = false;
  const schedule = () => {
    waiting = document.hidden;
    return waiting
      ? window.setTimeout(() => tick(performance.now()), 250)
      : requestAnimationFrame(tick);
  };
  const cancel = () => {
    if (waiting) clearTimeout(frame);
    else cancelAnimationFrame(frame);
  };
  const tick = (time: number) => {
    let seconds = Math.min((time - last) / 1000, document.hidden ? 2 : STEP);
    last = time;
    evening.step(seconds);
    if (holding?.thing.kind === "disc" && time - holding.moved > HELD) machine.turnDisc(0, 1);
    if (still && !holding) {
      // Straight to the end of whatever is going on.
      for (let i = 0; i < 900 && (shelf?.moving || row.moving || machine.busy); i++) advance(1 / 60, true);
      power = machine.running ? 1 : 0;
    }
    for (; seconds > STEP; seconds -= STEP) advance(STEP);
    advance(Math.max(seconds, 0));
    report();
    // The song goes on when the player is scrolled away.
    if (seen) draw();
    frame = settled() ? 0 : schedule();
  };
  const wake = () => {
    if (frame || signal.aborted) return;
    last = performance.now();
    frame = schedule();
  };

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const { above, below } = spare(width);
    layout = stage.fit(width, height, above, below);
    shelf = shelf ? shelf.moveTo(layout) : new Shelf(records.length, layout);
    shelf.carry = (i, home) => {
      const way = row.way(i);
      return way ? between(home, rowPose(stage.camera, width, height, i - row.place), way) : home;
    };
    draw();
    wake();
  };

  // --- What hands do.
  const rays = new Raycaster();
  const point = (event: { clientX: number; clientY: number }) => {
    const box = canvas.getBoundingClientRect();
    rays.setFromCamera(
      new Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2
      ),
      stage.camera
    );
    return rays;
  };
  const find = (event: { clientX: number; clientY: number }) =>
    shelf && hands.find(point(event), layout, machine, shelf);
  /** Which way something lies, seen from a place on the table. */
  const angleFrom = (event: PointerEvent, x: number, z: number, height: number) => {
    const at = onHeight(point(event), height);
    return at ? Math.atan2(at.z - z, at.x - x) : 0;
  };
  const pivot = () => [layout.deck[0] + deck.pivot[0], layout.deck[1] - deck.pivot[1]] as const;

  interface Holding {
    thing: Thing;
    x: number;
    y: number;
    since: number;
    moved: number;
    /** It has moved too far for a tap. */
    dragged: boolean;
    angle: number;
    swing: number;
  }
  let holding: Holding | null = null;

  /** Says what is under the pointer, and lets a sleeve come up. */
  const show = (thing: Thing | null) => {
    if (!shelf) return;
    const asked = thing && "record" in thing ? thing.record ?? null : null;
    if (shelf.asked !== asked) {
      shelf.asked = asked;
      wake();
    }
    canvas.dataset.over = thing?.kind ?? "";
    if (!thing) {
      onPoint(null);
      return;
    }
    const [dx, dz] = layout.deck;
    const on = ([x, y]: number[], height: number) => new Vector3(dx + x, height, dz - y);
    let at: Vector3;
    if (thing.kind === "sleeve") {
      const rise = shelf.flights[thing.record].at > 0 ? RISE.playing : RISE.asked;
      const { position, quaternion } = shelf.sleeve(thing.record, rise);
      at = position.add(new Vector3(0, SLEEVE.size, 0).applyQuaternion(quaternion));
    } else if (thing.kind === "crate") {
      const [cx, cz] = layout.crate;
      at = new Vector3(cx, deck.crate[2], cz + deck.crate[1] / 2);
    } else if (thing.kind === "arm")
      at = new Vector3(0, 0.12, deck.reach - 0.55).applyEuler(stage.arm.rotation)
        .add(on(deck.pivot, deck.armUp));
    else if (thing.kind === "disc") at = on([deck.spindle[0], deck.spindle[1] + 1.2], deck.discTop);
    else if (thing.kind === "start" || thing.kind === "back" || thing.kind === "next")
      at = on([deck[thing.kind][0], deck[thing.kind][1] + 0.2], deck.top + 0.05);
    else if (thing.kind === "speed") at = on([deck.speed[0], deck.speed[1] + 0.42], deck.top + 0.1);
    else at = on([deck.fader[0], deck.fader[1] + deck.fader[2] / 2 + 0.25], deck.top);
    const { x, y } = stage.onPicture(at);
    onPoint({ thing, x: Math.round(x), y: Math.round(y) });
  };

  const toggle = () => {
    if (!shelf) return;
    if (shelf.chosen === null) {
      choose(0);
      return;
    }
    if (machine.record === null) {
      eager = !eager;
      if (!eager) machine.park();
    }
    else if (machine.on) machine.pause();
    else machine.play();
    wake();
  };
  /** `peek` is set when it already looks out of its sleeve, in the row. */
  const choose = (i: number | null, peek?: number) => {
    if (!shelf) return;
    if (i === null) machine.park();
    else if (machine.record !== i) machine.makeWay();
    if (i !== null && peek !== undefined) shelf.launch(i, peek);
    else shelf.choose(i);
    eager = i !== null;
    if (i !== null) {
      // The song can come along while the record is on its way.
      sound.load(records[i]).catch(() => {});
      if (machine.record === i) {
        eager = false;
        machine.play();
      }
    }
    wake();
  };
  /** The record so many places further on. After the last comes the first. */
  const neighbour = (by: number) => {
    const now = shelf?.chosen ?? (by > 0 ? -1 : 0);
    return (now + by + records.length) % records.length;
  };
  /** Lines the records up, with this one in the middle. */
  const browse = (i = shelf?.chosen ?? 0) => {
    if (!shelf || row.to) return;
    show(null);
    browsing = row.place = i;
    row.to = 1;
    row.picked = false;
    wake();
  };
  /** Back into the crate, and on with the one that was picked, if any. */
  const leaveRow = (pick: number | null = null) => {
    if (!row.to) return;
    browsing = null;
    row.to = 0;
    row.picked = pick !== null && shelf?.chosen !== pick;
    if (pick !== null) {
      const peek = row.peeks[pick] / PEEK;
      row.peeks[pick] = 0;
      choose(pick, peek);
    }
    wake();
  };
  const setSpeed = (speed: Speed) => {
    if (speed !== machine.speed) sound.noise("switch");
    machine.setSpeed(speed);
    wake();
  };
  const setVolume = (next: number) => {
    volume = Math.min(Math.max(next, 0), 1);
    sound.setVolume(volume);
    onVolume(volume);
    wake();
  };
  const slide = (event: PointerEvent) => {
    const at = onHeight(point(event), deck.top + 0.08);
    if (!at) return;
    const [, y, long] = deck.fader;
    setVolume((layout.deck[1] - at.z - (y - long / 2)) / long);
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !shelf || holding || row.to) return;
    sound.unlock();
    let thing = find(event);
    // Sleeves stand too close together for a finger; it gets to see them all.
    if (event.pointerType !== "mouse" && thing?.kind === "sleeve")
      thing = { kind: "crate", record: thing.record };
    if (event.pointerType !== "mouse") show(thing);
    if (!thing) return;
    const now = performance.now();
    holding = {
      thing, x: event.clientX, y: event.clientY, since: now, moved: now,
      dragged: false, angle: 0, swing: machine.swing,
    };
    if (thing.kind === "disc") {
      const { x, z } = shelf.spindle;
      holding.angle = angleFrom(event, x, z, deck.discTop);
      machine.takeDisc();
    }
    if (thing.kind === "arm") holding.angle = angleFrom(event, ...pivot(), deck.armUp);
    if (thing.kind === "fader") slide(event);
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.held = "";
    wake();
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (!shelf) return;
    if (!holding) {
      if (event.pointerType === "mouse") show(find(event));
      return;
    }
    const { thing } = holding;
    const now = performance.now();
    if (!holding.dragged) {
      if (Math.hypot(event.clientX - holding.x, event.clientY - holding.y) < NUDGE) {
        if (thing.kind !== "disc" && thing.kind !== "fader") return;
      } else {
        holding.dragged = true;
        if (thing.kind === "arm") machine.takeArm();
        onPoint(null);
      }
    }
    if (thing.kind === "disc") {
      const { x, z } = shelf.spindle;
      const angle = angleFrom(event, x, z, deck.discTop);
      machine.turnDisc(spin(holding.angle, angle), (now - holding.moved) / 1000);
      holding.angle = angle;
    } else if (thing.kind === "arm") {
      // It turns by as much as the hand moves around the pivot.
      const angle = angleFrom(event, ...pivot(), deck.armUp);
      machine.moveArm(holding.swing + spin(holding.angle, angle));
    } else if (thing.kind === "fader") slide(event);
    else if (thing.kind === "sleeve") {
      const flight = shelf.flights[thing.record];
      if (flight.at > 0.5 && shelf.holding !== thing.record) return;
      const at = onHeight(point(event), CARRY);
      if (at) shelf.hold(thing.record, at);
    }
    holding.moved = now;
    wake();
  }, { signal });

  const letGo = (event: PointerEvent, meant: boolean) => {
    // Phones only allow sound once a finger lifts, not when it lands.
    if (meant) sound.unlock();
    if (!holding || !shelf) return;
    const { thing, dragged, since } = holding;
    holding = null;
    delete canvas.dataset.held;
    const tapped = meant && !dragged;
    if (thing.kind === "disc") {
      machine.letDiscGo();
      if (tapped && performance.now() - since < TAP) toggle();
    } else if (thing.kind === "arm") {
      if (dragged) machine.letArmGo();
      else if (tapped) {
        if (machine.swing > PARKED && machine.record !== null) machine.park();
        else toggle();
      }
    } else if (thing.kind === "start" && tapped) toggle();
    else if (thing.kind === "back" && tapped) choose(neighbour(-1));
    else if (thing.kind === "next" && tapped) choose(neighbour(1));
    else if (thing.kind === "crate" && tapped) browse(thing.record);
    else if (thing.kind === "speed" && tapped) setSpeed(machine.speed === 33 ? 45 : 33);
    else if (thing.kind === "sleeve") {
      const { record } = thing;
      if (shelf.holding === record) {
        const at = shelf.flights[record].held;
        const over = meant && !!at && Math.hypot(at.x - shelf.spindle.x, at.z - shelf.spindle.z) < CATCH;
        if (over && machine.record !== null) {
          // Another one lies there; it makes room while this one hovers.
          shelf.drop(true);
          choose(record);
        } else {
          shelf.drop(over);
          if (shelf.chosen === null) machine.park();
          // Someone who puts it on by hand may want to bring the arm over too.
          eager = false;
        }
      } else if (tapped) choose(shelf.chosen === record ? null : record);
    }
    if (row.to || thing.kind === "crate") show(null);
    else if (event.pointerType === "mouse") show(find(event));
    wake();
  };
  canvas.addEventListener("pointerup", (event) => letGo(event, true), { signal });
  canvas.addEventListener("pointercancel", (event) => letGo(event, false), { signal });
  canvas.addEventListener("lostpointercapture", (event) => letGo(event, false), { signal });
  canvas.addEventListener("pointerleave", (event) => {
    if (!holding && event.pointerType === "mouse") show(null);
  }, { signal });
  // A finger on a part that can be moved keeps the page from scrolling.
  canvas.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    const kind = find(event.touches[0])?.kind;
    if (kind === "arm" || kind === "fader" || (kind === "disc" && machine.running))
      event.preventDefault();
  }, { signal, passive: false });
  canvas.addEventListener("contextmenu", (event) => {
    if (holding) event.preventDefault();
  }, { signal });

  document.addEventListener("visibilitychange", () => {
    if (!frame) return;
    cancel();
    frame = schedule();
  }, { signal });

  const stopNights = onNight(() => {
    evening.turn(isNight());
    wake();
  });
  const stopLight = lightMain(canvas, evening, () => wake());

  fit();
  let appeared = () => {};
  /** Resolves with the first picture. */
  const drawn = new Promise<void>((done) => (appeared = done));
  const appear = () => {
    if (signal.aborted) return;
    warm = true;
    draw();
    wake();
    appeared();
  };
  stage.warm(isNight(), appear).catch(appear);
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([{ isIntersecting }]) => {
    seen = isIntersecting;
    if (seen) wake();
  });
  sight.observe(canvas);

  return {
    shown: drawn,
    toggle: () => {
      sound.unlock();
      toggle();
    },
    choose: (i: number) => {
      sound.unlock();
      choose(i);
    },
    skip: (by: 1 | -1) => {
      sound.unlock();
      choose(neighbour(by));
    },
    browse,
    /** Which place in the row is in the middle now. */
    look: (place: number) => {
      row.place = Math.min(Math.max(place, 0), records.length - 1);
      wake();
    },
    leaveRow: (pick?: number) => {
      sound.unlock();
      leaveRow(pick);
    },
    setSpeed,
    setVolume,
    /** The sound tells where it is in the song. */
    hearAt: (seconds: number) => {
      if (performance.now() - jumped > STALE) machine.hearAt(seconds);
    },
    stop: () => {
      listeners.abort();
      stopNights();
      stopLight();
      sizes.disconnect();
      sight.disconnect();
      cancel();
      hands.dispose();
      stage.dispose();
    },
  };
};
