import {
  Mesh,
  Plane,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type PerspectiveCamera,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { ProjectId } from "../../data/portfolio.data";
import { isNight, onNight } from "../../theme/night";
import { Evening } from "../shared/evening";
import { lightMain } from "../shared/mainPiece";
import { letGo } from "../shared/memory";
import { warmUp } from "../shared/warmUp";
import type { Push } from "./shaking";
import { throwShadows } from "../shared/shadows";
import { LOOKS, makeBlocks } from "./blocks";
import { burst, makeEar, stepBits, type Bit } from "./debris";
import { makeDustDrawing } from "./dustDrawing";
import { Feather } from "./feather";
import { LAMP, makeLighting } from "./lighting";
import type { Model } from "./model";
import { makeMotes } from "./motes";
import { makePieces } from "./pieceMaterial";
import { makeProps } from "./props";
import { BLOCK_SIZE, Room, type Blow } from "./room";
import { paceAfter, WORTH } from "./slow";
import type { makeSound } from "./sound";
import { makeView } from "./view";

export type Tool = "hammer" | "ball" | "feather" | "hand";

export interface Status {
  /** How many lumps it is in. */
  parts: number;
  /** The small blocks fell out of the head. */
  spilled: boolean;
}

/** A block that opens a project is being pointed at. */
export interface Tag {
  project: ProjectId;
  /** Right above the block, in pixels from the corner of the picture. */
  x: number;
  y: number;
  /** A finger cannot point first, so it gets something to tap. */
  tapped: boolean;
}

/** Where the ball is aimed, in pixels, and how hard it would fly, from 0 to 1. */
export interface Aim {
  x: number;
  y: number;
  power: number;
}

interface Parts {
  canvas: HTMLCanvasElement;
  model: Model;
  /** Without motion, the outcome of a blow is shown but not the way there. */
  still: boolean;
  onStatus: (status: Status) => void;
  onKnock: (strength: number) => void;
  onTag: (tag: Tag | null) => void;
  onAim: (aim: Aim | null) => void;
  onOpen: (project: ProjectId) => void;
  sound: ReturnType<typeof makeSound>;
}

/** Gold stays while someone looks around the site, until the page reloads. */
let kept: Uint8Array | undefined;
/** How long new gold takes to rise, in seconds. */
const POUR = 0.95;
/** Blocks open nothing before this, so that nobody leaves by accident. */
const READY_AFTER = 1.1;
/** A press that moves less than this, in pixels, is not a drag. */
const NUDGE = 6;
/** How far next to a block a finger may land, in pixels. */
const FINGER = 26;

/** A finger covers what it points at, so the ball is aimed this far above it. */
const ABOVE_FINGER = 56;

/** The hammer waits in front of the statue, beside the mouse. */
const POISE = { z: 0.34, x: 0.09, y: 0.05 };
/** How much of the bright room steel, resin and gold still mirror at night. */
const MIRRORED = { steel: 0.12, resin: 0.12, gold: 0.35 };
/** Longest that a motionless visitor waits for things to settle, in seconds. */
const SETTLE = 6;

export const startScene = ({ 
  canvas, model, still, sound, onStatus, onKnock, onTag, onAim, onOpen,
}: Parts) => {
  const { statue, hammer, blueprint, engine } = model;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  throwShadows(renderer);
  const scene = new Scene();

  const lighting = makeLighting();
  const drawing = makeDustDrawing(lighting.spot);
  const motes = makeMotes(LAMP);
  // Steel needs something to reflect.
  const reflections = new PMREMGenerator(renderer);
  const surroundings = reflections.fromScene(new RoomEnvironment(), 0.04);
  const pieces = makePieces(
    statue, blueprint.pieces.length, blueprint.bonds, surroundings.texture
  );
  const blocks = makeBlocks();
  const props = makeProps(surroundings.texture);
  const feather = new Feather();
  hammer.material.envMap = surroundings.texture;
  hammer.material.envMapIntensity = 0.55;
  // The file's own offset stays inside a holder that follows the physics.
  const holder = new Mesh();
  holder.add(hammer);
  for (const mesh of [statue, hammer]) mesh.castShadow = mesh.receiveShadow = true;
  scene.add(
    statue, holder, props.ball, props.feather, ...blocks.meshes, ...drawing.objects, motes.points, ...lighting.objects
  );

  const evening = new Evening(isNight(), still);
  // On the statue only the gold mirrors the room.
  const shiny = ([
    [statue.material, MIRRORED.gold], [hammer.material, MIRRORED.steel], [props.ball.material, MIRRORED.resin],
  ] as const).map(([material, left]) => ({ material, day: material.envMapIntensity, left }));
  const light = ({ dark, lamp }: { dark: number; lamp: number } = evening) => {
    lighting.set(dark, lamp);
    drawing.light(dark, lamp);
    motes.light(lamp);
    props.light(dark);
    for (const { material, day, left } of shiny)
      material.envMapIntensity = day * (1 - (1 - left) * dark);
  };

  const listen = makeEar();
  kept ??= new Uint8Array(blueprint.bonds.length);
  const room = new Room(engine, blueprint, Math.random, kept);
  let gold = kept.slice();
  pieces.gild(gold, gold);
  /** How long the new gold has been rising, in seconds. */
  let pouring = POUR;
  let mending = false;
  let camera: PerspectiveCamera;
  let bits: Bit[] = [];
  let tool: Tool = "hammer";
  let parts = 1;
  let spilled = false;
  /** How many lumps were joined by hand. */
  let joined = 0;
  /** Real seconds since the great break, and whether there was one already. */
  let slowed = Infinity;
  let great = false;
  /** For how long the blocks have been out, in seconds. */
  let out = 0;
  let tagged: { block: number; tapped: boolean } | null = null;
  let shown: Tag | null = null;
  let above = 1;
  /** It waits to fall in until someone can see it. */
  let arrived = false;
  let seen = false;
  /** Nothing is drawn before the graphics card is ready: that holds up the page. */
  let ready = false;

  const middleOf = (block: number) => onPicture(room.blockPoses()[block].position);
  const onPicture = (point: Vector3) => {
    const at = point.clone().project(camera);
    return {
      x: ((at.x + 1) / 2) * canvas.clientWidth,
      y: ((1 - at.y) / 2) * canvas.clientHeight,
    };
  };
  const showTag = () => {
    if (tagged && !isReady(tagged.block)) tagged = null;
    const project = tagged && LOOKS[tagged.block].project;
    if (!tagged || !project) {
      if (shown) onTag((shown = null));
      delete canvas.dataset.link;
      return;
    }
    canvas.dataset.link = "";
    const { x, y } = middleOf(tagged.block);
    const size = (BLOCK_SIZE * canvas.clientHeight) /
      (2 * camera.position.length() * Math.tan((camera.fov * Math.PI) / 360));
    const next = {
      project, tapped: tagged.tapped, x: Math.round(x), y: Math.round(y - size * 0.8),
    };
    if (shown && (["project", "tapped", "x", "y"] as const).every((k) => shown?.[k] === next[k]))
      return;
    onTag((shown = next));
  };
  /** It opens a project, and lies still enough to be meant. */
  const isReady = (block: number) => {
    const body = room.blocks[block];
    if (!body || !LOOKS[block].project || out < READY_AFTER) return false;
    const { x, y, z } = body.linvel();
    return Math.hypot(x, y, z) < 0.25;
  };

  const draw = () => {
    if (!ready) return;
    light();
    room.writePoses(pieces.poses);
    pieces.update();
    const { x, y, z } = room.hammer.translation();
    holder.position.set(x, y, z);
    holder.quaternion.copy(room.hammer.rotation());
    blocks.place(room.blockPoses());
    props.ball.visible = !!room.ball;
    if (room.ball) {
      props.ball.position.copy(room.ball.translation());
      props.ball.quaternion.copy(room.ball.rotation());
    }
    props.feather.visible = feather.size > 0;
    props.feather.position.copy(feather.at);
    props.feather.quaternion.copy(feather.turn);
    props.feather.scale.setScalar(Math.max(feather.size, 0.001));
    showTag();
    const { power, target } = room;
    onAim(power !== null && target ? { ...onPicture(target), power } : null);
    drawing.update(bits);
    renderer.render(scene, camera);
  };

  const report = () => {
    const now = room.lumps.length;
    const open = room.blocks.length > 0;
    if (room.mending || (now === parts && open === spilled)) return;
    if (now > parts && !still) sound.hear([], 0, now - parts);
    if (now - parts >= WORTH && !great && !still) {
      great = true;
      slowed = 0;
    }
    if (now === 1) great = false;
    parts = now;
    spilled = open;
    onStatus({ parts, spilled });
  };

  /** Gold rises in the cracks that were just closed, all of them or a few. */
  const pour = (seconds: number) => {
    const closed = mending && !room.mending;
    if (closed || room.joined > joined) {
      if (!closed) sound.seat();
      // Without motion it is simply there.
      if (still) gold = room.gold.slice();
      pieces.gild(room.gold, gold);
      gold = room.gold.slice();
      pouring = still ? POUR : 0;
    }
    joined = room.joined;
    mending = room.mending;
    pouring = Math.min(pouring + seconds, POUR);
    pieces.pour(pouring / POUR);
  };

  let frame = 0;
  let last = 0;
  let waited = 0;
  let blows: Blow[] = [];
  const hardest = (all: Blow[]) =>
    all.reduce((best, blow) => (blow.strength > best.strength ? blow : best));
  const tick = (time: number) => {
    const seconds = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (still && !room.holding && room.power === null) {
      // Works out how it ends, a little at a time, then shows only that.
      const until = performance.now() + 10;
      const before = blows.length;
      while (!room.resting && waited < SETTLE && performance.now() < until) {
        blows.push(...room.advance(1 / 60));
        waited += 1 / 60;
        out = room.blocks.length ? out + 1 / 60 : 0;
      }
      if (blows.length > before) blows = [hardest(blows)];
      if (!room.resting && waited < SETTLE) {
        frame = requestAnimationFrame(tick);
        return;
      }
      frame = 0;
      sound.hear(blows, 1, Math.max(room.lumps.length - parts, 0));
      blows = [];
      report();
      pour(0);
      draw();
      return;
    }
    evening.step(seconds);
    slowed += seconds;
    const pace = paceAfter(slowed);
    const passed = seconds * pace;
    blows = arrived ? room.advance(passed, pace) : [];
    out = room.blocks.length ? out + seconds : 0;
    // Blocks are too light to raise dust.
    const heavy = blows.filter(({ kind }) => kind !== "block");
    const strength = listen(heavy, seconds);
    sound.hear(blows, seconds, 0);
    if (strength > 0 && !still) {
      bits.push(...burst(heavy));
      motes.stir(strength);
      onKnock(strength);
    }
    bits = stepBits(bits, passed, room.gravity);
    motes.step(passed);
    feather.step(seconds);
    blows = [];
    report();
    pour(seconds);
    draw();
    // Asleep once everything lies still and the dust has settled.
    const done =
      (room.resting || !arrived) && !bits.length && pouring >= POUR && feather.resting &&
      pace === 1 && evening.resting && motes.resting;
    frame = done || !seen ? 0 : requestAnimationFrame(tick);
  };
  /** Draws until nothing changes any more. */
  const run = () => {
    if (frame || !seen || !ready) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    room.wake();
    waited = 0;
    run();
  };

  const fit = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const view = makeView(width, height);
    camera = view.camera;
    above = view.above;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    motes.fit(canvas.height);
    lighting.fit(view.walls.right + 0.15);
    room.setWalls(view.walls);
    if (!arrived && !still) room.drop(above);
    draw();
    wake();
  };

  const ray = new Raycaster();
  /** A ray from the eye through the pointer. */
  const aim = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        ((clientX - box.left) / box.width) * 2 - 1,
        1 - ((clientY - box.top) / box.height) * 2
      ),
      camera
    );
    return ray.ray;
  };
  const onPlane = (event: MouseEvent, normal: Vector3, at: Vector3) =>
    aim(event).intersectPlane(
      new Plane().setFromNormalAndCoplanarPoint(normal, at),
      new Vector3()
    );

  const poise = (event: PointerEvent) => {
    if (still || event.pointerType !== "mouse") return;
    if (tool !== "hammer" && tool !== "feather") return;
    const point = onPlane(event, new Vector3(0, 0, 1), new Vector3(0, 0, POISE.z));
    if (!point) return;
    if (tool === "feather") {
      feather.poise(point);
      wake();
      return;
    }
    point.x += (point.x < 0 ? -1 : 1) * POISE.x;
    point.y = Math.max(point.y + POISE.y, 0.3);
    room.poise(point);
    wake();
  };

  /** Does what the tool in the hand does. */
  const act = (point: Vector3, normal: Vector3, look: Vector3) => {
    if (tool !== "feather") room.strike(point, normal, look);
    else if (!still) feather.tickle(point.clone().addScaledVector(normal, 0.01));
  };
  const strikeAt = (event: MouseEvent) => {
    const { origin, direction } = aim(event);
    const hit = room.look(origin, direction, { blocks: true });
    const floor = onPlane(event, new Vector3(0, 1, 0), new Vector3());
    if (hit) act(hit.point, hit.normal, direction);
    else if (floor && floor.z > -0.4 && direction.y < 0)
      act(floor, new Vector3(0, 1, 0), direction);
    wake();
  };

  /** What the ball flies at: something, the floor, or just past the statue. */
  const spotAt = (event: MouseEvent, up = byMouse ? 0 : ABOVE_FINGER) => {
    const at = { clientX: event.clientX, clientY: event.clientY - up } as MouseEvent;
    const { origin, direction } = aim(at);
    const hit = room.look(origin, direction, { blocks: true });
    if (hit) return hit.point;
    const floor = onPlane(at, new Vector3(0, 1, 0), new Vector3());
    if (floor && floor.z > -0.4 && direction.y < 0) return floor;
    return onPlane(at, new Vector3(0, 0, 1), new Vector3());
  };
  const canTake = (event: { clientX: number; clientY: number }) => {
    const { origin, direction } = aim(event);
    return !!room.look(origin, direction, { hammer: true, blocks: true });
  };

  /** The block under the pointer that opens something, if any. */
  const linkAt = (event: MouseEvent, loose = false) => {
    const { origin, direction } = aim(event);
    const hit = room.look(origin, direction, { blocks: true });
    const found = room.blocks.findIndex((body) => body.handle === hit?.body.handle);
    if (found >= 0 && isReady(found)) return found;
    if (!loose || !room.blocks.length) return -1;
    const box = canvas.getBoundingClientRect();
    const away = room.blocks.map((_, block) => {
      if (!isReady(block)) return Infinity;
      const { x, y } = middleOf(block);
      return Math.hypot(x - event.clientX + box.left, y - event.clientY + box.top);
    });
    const least = Math.min(...away);
    return least < FINGER ? away.indexOf(least) : -1;
  };
  const point = (block: number, tapped: boolean) => {
    tagged = block < 0 ? null : { block, tapped };
    showTag();
  };
  const open = (block: number) => {
    const { project } = LOOKS[block];
    if (project) onOpen(project);
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  const facing = new Vector3();
  const held = new Vector3();
  let byMouse = true;
  /** Where the hand pressed a block, until it turns out to be a drag. */
  let pressed: { block: number; x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (event) => {
    byMouse = event.pointerType === "mouse";
    if (event.button !== 0 || !arrived || room.mending) return;
    sound.unlock();
    const link = linkAt(event, !byMouse);
    if (tool === "ball") {
      if (link >= 0) {
        if (byMouse) open(link);
        else point(link, true);
        return;
      }
      // Next to everything, a finger scrolls the page.
      if (!byMouse && !canTake(event)) return;
      const spot = spotAt(event);
      if (!spot) return;
      point(-1, false);
      room.aim(spot);
      canvas.setPointerCapture(event.pointerId);
      canvas.dataset.held = "";
      wake();
      return;
    }
    if (tool !== "hand") {
      // A finger may be about to scroll, so it strikes when it lifts.
      if (byMouse && link >= 0) open(link);
      else if (byMouse) strikeAt(event);
      return;
    }
    pressed = link < 0 ? null : { block: link, x: event.clientX, y: event.clientY };
    if (!pressed) point(-1, false);
    const { origin, direction } = aim(event);
    const hit = room.look(origin, direction, { hammer: true, blocks: true });
    if (!hit) return;
    held.copy(hit.point);
    camera.getWorldDirection(facing).setY(0).normalize();
    room.grab(hit.body, hit.point);
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.held = "";
    wake();
  }, { signal });
  canvas.addEventListener("pointermove", (event) => {
    if (!arrived) return;
    if (room.power !== null) {
      const spot = spotAt(event);
      if (spot) room.aimAt(spot);
      return;
    }
    if (!room.holding) {
      if (event.pointerType === "mouse") point(linkAt(event), false);
      poise(event);
      return;
    }
    if (pressed) {
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < NUDGE) return;
      pressed = null;
      point(-1, false);
    }
    // Things hang in the middle of the room, clear of the front and back.
    held.z = Math.min(Math.max(held.z, -0.1), 0.15);
    const target = onPlane(event, facing, held);
    if (!target) return;
    target.y = Math.max(target.y, 0.03);
    room.haul(target);
    wake();
  }, { signal });
  const release = () => {
    delete canvas.dataset.held;
    // Only letting go throws the ball; anything else puts it back.
    room.putBall();
    if (room.holding) room.letGo();
    wake();
  };
  canvas.addEventListener("pointerup", () => {
    // Phones only allow sound once a finger lifts, not when it lands.
    if (arrived) sound.unlock();
    const link = pressed;
    pressed = null;
    room.bowl();
    release();
    if (!link) return;
    if (byMouse) open(link.block);
    else point(link.block, true);
  }, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener("lostpointercapture", release, { signal });
  canvas.addEventListener("pointerleave", () => {
    room.poise(null);
    feather.poise(null);
    if (!tagged?.tapped) point(-1, false);
    wake();
  }, { signal });
  // A tap: the browser only sends this when the finger did not scroll.
  canvas.addEventListener("click", (event) => {
    if (tool === "hand" || tool === "ball" || byMouse || !arrived || room.mending) return;
    sound.unlock();
    const link = linkAt(event, true);
    point(link, true);
    if (link < 0) strikeAt(event);
  }, { signal });
  // Only a finger that takes hold of something keeps the page from scrolling.
  canvas.addEventListener("touchstart", (event) => {
    if ((tool !== "hand" && tool !== "ball") || event.touches.length !== 1) return;
    if (canTake(event.touches[0])) event.preventDefault();
  }, { signal, passive: false });
  // Holding a finger down is aiming, not asking for a menu.
  canvas.addEventListener("contextmenu", (event) => {
    if (room.holding || room.power !== null) event.preventDefault();
  }, { signal });

  fit();
  let appeared = () => {};
  /** Resolves with the first picture. */
  const drawn = new Promise<void>((done) => (appeared = done));
  const begin = () => {
    const first = !ready;
    ready = true;
    draw();
    appeared();
    if (first && (arrived || still)) wake();
  };
  warmUp({
    renderer, scene, camera: () => camera!, night: isNight(),
    light: (dark, lamp) => light({ dark, lamp }),
    show: begin,
    gone: () => signal.aborted,
  }).catch(begin);
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(
    ([{ isIntersecting, intersectionRatio }]) => {
      seen = isIntersecting;
      if (intersectionRatio >= 0.45 && !arrived) {
        arrived = true;
        if (!still) sound.arrive();
      }
      if (seen && (arrived || still)) wake();
    },
    { threshold: [0, 0.45] }
  );
  sight.observe(canvas);
  // Only the light changes: whatever is falling or breaking goes on as it was.
  const relight = () => {
    motes.stir(0);
    // Out of sight there is no show, only the outcome.
    if (!seen) evening.step(Infinity);
    if (seen) run();
    else draw();
  };
  const stopListening = onNight(() => {
    evening.turn(isNight());
    relight();
  });
  const stopLight = lightMain(canvas, evening, relight);

  return {
    shown: drawn,
    setTool: (next: Tool) => {
      tool = next;
      room.poise(null);
      feather.poise(null);
      room.putBall();
      if (next === "ball") room.bringBall();
      wake();
    },
    setMoon: (moon: boolean) => {
      room.setMoon(moon);
      wake();
    },
    shake: ({ x, y, z }: Push) => {
      if (!arrived || !seen) return;
      room.shake(new Vector3(x, y, z));
      wake();
    },
    /** Uses the tool on a good spot, for people who do not point. */
    strike: () => {
      sound.unlock();
      if (!arrived && !still) return;
      const { point, normal } = room.nextTarget();
      if (tool === "ball") {
        room.aim(point);
        wake();
        return;
      }
      act(point, normal, point.clone().sub(camera.position).normalize());
      wake();
    },
    /** The key is up: the ball flies, or goes back if they left. */
    release: (thrown: boolean) => {
      if (thrown) room.bowl();
      else room.putBall();
      wake();
    },
    mend: () => {
      sound.unlock();
      slowed = Infinity;
      if (still) {
        room.stand();
        gold = room.gold.slice();
        pieces.gild(gold, gold);
      } else {
        room.mend();
        sound.mend();
      }
      wake();
    },
    stop: () => {
      listeners.abort();
      stopListening();
      stopLight();
      sizes.disconnect();
      sight.disconnect();
      cancelAnimationFrame(frame);
      // Whoever comes back finds it mended, with gold in what they broke.
      room.stand();
      room.free();
      drawing.dispose();
      motes.dispose();
      blocks.dispose();
      props.dispose();
      pieces.dispose();
      surroundings.dispose();
      reflections.dispose();
      lighting.dispose();
      for (const { geometry, material } of [statue, hammer]) {
        geometry.dispose();
        for (const map of [
          material.map, material.normalMap, material.roughnessMap, material.metalnessMap,
        ])
          map?.dispose();
        material.dispose();
      }
      letGo(renderer);
    },
  };
};
