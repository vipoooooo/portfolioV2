import { Vector3 } from "three";

/** Metres per second, per second: walking stays below this, a real shake does not. */
const FROM = 13;
const HARDEST = 28;
/** Milliseconds between two jolts. */
const PAUSE = 700;

interface Motion {
  acceleration: { x: number | null; y: number | null; z: number | null } | null;
}

/** Tells a shake from walking about. Gives a sideways push from 0 to 1, or null. */
export const makeShakeEar = (random = Math.random) => {
  let last = -Infinity;
  return ({ acceleration }: Motion, now: number) => {
    const x = acceleration?.x ?? 0;
    const y = acceleration?.y ?? 0;
    const z = acceleration?.z ?? 0;
    const force = Math.hypot(x, y, z);
    if (force < FROM || now - last < PAUSE) return null;
    last = now;
    const push = new Vector3(x, 0, z * 0.4);
    // Shaken straight up and down, it still has to fall to one side.
    if (push.length() < 0.3 * force) push.set(random() < 0.5 ? -1 : 1, 0, 0);
    const hard = Math.min((force - FROM) / (HARDEST - FROM), 1);
    return push.setLength(0.8 + 0.2 * hard);
  };
};

type Asking = { requestPermission?: () => Promise<string> };

export const canShake = () =>
  typeof DeviceMotionEvent !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches;

/** Listens for shakes. iPhones ask the visitor first. Returns null if refused. */
export const listenForShakes = async (onShake: (push: Vector3) => void) => {
  const { requestPermission } = DeviceMotionEvent as unknown as Asking;
  if (requestPermission) {
    const answer = await requestPermission.call(DeviceMotionEvent).catch(() => "denied");
    if (answer !== "granted") return null;
  }
  const ear = makeShakeEar();
  const hear = (event: DeviceMotionEvent) => {
    const push = ear(event, performance.now());
    if (push) onShake(push);
  };
  window.addEventListener("devicemotion", hear);
  return () => window.removeEventListener("devicemotion", hear);
};
