import { Plane, Raycaster, Vector2, Vector3, type Camera, type Object3D } from "three";
import { followMouse } from "./lean";
import type { Sizes } from "./parts";

interface Parts {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  /** Whether this machine is the one in front. */
  on: () => boolean;
  /** Without motion, the eye does not follow the mouse. */
  still: boolean;
  camera: Camera;
  sizes: Sizes;
  /** Sound may only start from a touch. */
  unlock: () => void;
  press: () => void;
  release: (meant: boolean) => void;
  /** The strip, as long as it can be taken. */
  strip: () => Object3D | null;
  onSave: () => void;
  wake: () => void;
}

/** Mouse and fingers on the picture: the button, the strip, and the eye. */
export const watchHands = ({ canvas, signal, on: isOn, still, camera, sizes, unlock, press, release, strip, onSave, wake }: Parts) => {
  const rays = new Raycaster();
  const find = (event: PointerEvent): "button" | "strip" | null => {
    const box = canvas.getBoundingClientRect();
    const [u, v] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    rays.setFromCamera(new Vector2(u * 2 - 1, 1 - v * 2), camera);
    const met = rays.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), -sizes.face), new Vector3());
    const [x, y, r] = sizes.button;
    if (met && Math.hypot(met.x - x, met.y - y) < r * 1.25) return "button";
    const paper = strip();
    return paper && rays.intersectObject(paper).length ? "strip" : null;
  };

  let holding: "button" | "strip" | null = null;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || holding || !isOn()) return;
    unlock();
    holding = find(event);
    if (!holding) return;
    canvas.setPointerCapture(event.pointerId);
    if (holding === "button") press();
  }, { signal });
  const letGo = (event: PointerEvent, meant: boolean) => {
    // Phones only allow sound once a finger lifts, not when it lands.
    if (meant) unlock();
    const on = meant && holding === find(event);
    if (holding === "button") release(on);
    if (holding === "strip" && on) onSave();
    holding = null;
  };
  canvas.addEventListener("pointerup", (event) => letGo(event, true), { signal });
  canvas.addEventListener("pointercancel", (event) => letGo(event, false), { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" && isOn()) canvas.dataset.over = find(event) ?? "";
  }, { signal });
  return followMouse({ canvas, signal, on: isOn, still, wake });
};
