import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  Plane,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  type PerspectiveCamera,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { burst, makeEar, stepBits, type Bit } from "./debris";
import { makeDustDrawing } from "./dustDrawing";
import type { Model } from "./model";
import { makePieces } from "./pieceMaterial";
import { Room } from "./room";
import { makeView } from "./view";

export type Tool = "hammer" | "hand";

export interface Status {
  /** How many lumps it is in. */
  parts: number;
}

interface Parts {
  canvas: HTMLCanvasElement;
  model: Model;
  /** Without motion, the outcome of a blow is shown but not the way there. */
  still: boolean;
  onStatus: (status: Status) => void;
  onKnock: (strength: number) => void;
}

/** The hammer waits in front of the statue, beside the mouse. */
const POISE = { z: 0.34, x: 0.09, y: 0.05 };
/** Longest that a motionless visitor waits for things to settle, in seconds. */
const SETTLE = 6;

export const startScene = ({ canvas, model, still, onStatus, onKnock }: Parts) => {
  const { statue, hammer, blueprint, engine } = model;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new Scene();

  const key = new DirectionalLight("#ffffff", 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.005;
  key.position.set(-1.4, 3.2, 2.1);
  key.target.position.set(0, 0.2, 0);
  const rim = new DirectionalLight("#fff6e8", 0.5);
  rim.position.set(3, 1.5, -2);
  const ground = new Mesh(new PlaneGeometry(12, 8), new ShadowMaterial({ opacity: 0.24, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;

  const pieces = makePieces(statue, blueprint.pieces.length);
  const drawing = makeDustDrawing();
  // Steel needs something to reflect.
  const reflections = new PMREMGenerator(renderer);
  const surroundings = reflections.fromScene(new RoomEnvironment(), 0.04);
  hammer.material.envMap = surroundings.texture;
  hammer.material.envMapIntensity = 0.55;
  // The file's own offset stays inside a holder that follows the physics.
  const holder = new Mesh();
  holder.add(hammer);
  for (const mesh of [statue, hammer]) mesh.castShadow = mesh.receiveShadow = true;
  scene.add(
    statue, holder, ground, ...drawing.objects, key, key.target, rim,
    new HemisphereLight("#ffffff", "#cfc9bd", 1.1),
    new AmbientLight("#ffffff", 0.25)
  );

  const listen = makeEar();
  const room = new Room(engine, blueprint);
  let camera: PerspectiveCamera;
  let bits: Bit[] = [];
  let tool: Tool = "hammer";
  let parts = 1;
  let above = 1;
  /** It waits to fall in until someone can see it. */
  let arrived = false;
  let seen = false;

  const draw = () => {
    room.writePoses(pieces.poses);
    pieces.update();
    const { x, y, z } = room.hammer.translation();
    holder.position.set(x, y, z);
    holder.quaternion.copy(room.hammer.rotation());
    drawing.update(bits);
    renderer.render(scene, camera);
  };

  const report = () => {
    const now = room.lumps.length;
    if (room.mending || now === parts) return;
    parts = now;
    onStatus({ parts });
  };

  let frame = 0;
  let last = 0;
  let waited = 0;
  const tick = (time: number) => {
    const seconds = Math.min((time - last) / 1000, 0.05);
    last = time;
    if (still && !room.holding) {
      // Works out how it ends, a little at a time, then shows only that.
      const until = performance.now() + 10;
      while (!room.resting && waited < SETTLE && performance.now() < until) {
        room.advance(1 / 60);
        waited += 1 / 60;
      }
      if (!room.resting && waited < SETTLE) {
        frame = requestAnimationFrame(tick);
        return;
      }
      frame = 0;
      report();
      draw();
      return;
    }
    const blows = room.advance(seconds);
    const strength = listen(blows, seconds);
    if (strength > 0 && !still) {
      bits.push(...burst(blows));
      onKnock(strength);
    }
    bits = stepBits(bits, seconds);
    report();
    draw();
    // Asleep once everything lies still and the dust has settled.
    const done = room.resting && !bits.length;
    frame = done || !seen ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    room.wake();
    waited = 0;
    if (frame || !seen) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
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
    const reach = view.walls.right + 0.15;
    Object.assign(key.shadow.camera, {
      left: -reach, right: reach, top: 1.1, bottom: -0.8, near: 0.5, far: 7,
    });
    key.shadow.camera.updateProjectionMatrix();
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
    if (still || event.pointerType !== "mouse" || tool !== "hammer") return;
    const point = onPlane(event, new Vector3(0, 0, 1), new Vector3(0, 0, POISE.z));
    if (!point) return;
    point.x += (point.x < 0 ? -1 : 1) * POISE.x;
    point.y = Math.max(point.y + POISE.y, 0.3);
    room.poise(point);
    wake();
  };

  const strikeAt = (event: MouseEvent) => {
    const { origin, direction } = aim(event);
    const hit = room.look(origin, direction);
    const floor = onPlane(event, new Vector3(0, 1, 0), new Vector3());
    if (hit) room.strike(hit.point, hit.normal, direction);
    else if (floor && floor.z > -0.4 && direction.y < 0)
      room.strike(floor, new Vector3(0, 1, 0), direction);
    wake();
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  const facing = new Vector3();
  const held = new Vector3();
  let byMouse = true;
  canvas.addEventListener("pointerdown", (event) => {
    byMouse = event.pointerType === "mouse";
    if (event.button !== 0 || !arrived || room.mending) return;
    if (tool === "hammer") {
      // A finger may be about to scroll, so it strikes when it lifts.
      if (byMouse) strikeAt(event);
      return;
    }
    const { origin, direction } = aim(event);
    const hit = room.look(origin, direction, true);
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
    if (!room.holding) {
      poise(event);
      return;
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
    if (!room.holding) return;
    room.letGo();
    wake();
  };
  canvas.addEventListener("pointerup", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener("lostpointercapture", release, { signal });
  canvas.addEventListener("pointerleave", () => {
    room.poise(null);
    wake();
  }, { signal });
  // A tap: the browser only sends this when the finger did not scroll.
  canvas.addEventListener("click", (event) => {
    if (tool === "hammer" && !byMouse && arrived && !room.mending)
      strikeAt(event);
  }, { signal });
  // Only a finger that takes hold of something keeps the page from scrolling.
  canvas.addEventListener("touchstart", (event) => {
    if (tool !== "hand" || event.touches.length !== 1) return;
    const { origin, direction } = aim(event.touches[0]);
    if (room.look(origin, direction, true)) event.preventDefault();
  }, { signal, passive: false });

  fit();
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);
  const sight = new IntersectionObserver(
    ([{ isIntersecting, intersectionRatio }]) => {
      seen = isIntersecting;
      if (intersectionRatio >= 0.45) arrived = true;
      if (seen && (arrived || still)) wake();
    },
    { threshold: [0, 0.45] }
  );
  sight.observe(canvas);

  return {
    setTool: (next: Tool) => {
      tool = next;
      room.poise(null);
      wake();
    },
    /** One good blow, for people who do not point. */
    strike: () => {
      const { point, normal } = room.nextTarget();
      room.strike(point, normal, point.clone().sub(camera.position).normalize());
      wake();
    },
    mend: () => {
      if (still) room.stand();
      else room.mend();
      wake();
    },
    stop: () => {
      listeners.abort();
      sizes.disconnect();
      sight.disconnect();
      cancelAnimationFrame(frame);
      room.free();
      drawing.dispose();
      pieces.dispose();
      surroundings.dispose();
      reflections.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      for (const { geometry, material } of [statue, hammer]) {
        geometry.dispose();
        for (const map of [
          material.map, material.normalMap, material.roughnessMap, material.metalnessMap,
        ])
          map?.dispose();
        material.dispose();
      }
      key.shadow.map?.dispose();
      renderer.dispose();
    },
  };
};
