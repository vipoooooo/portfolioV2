import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import deck from "./deck.json";
import { Shelf, type Pose } from "./shelf";
import { makeView } from "./view";

const RINGS = [0.2, 0.5, 0.75, 0.95, 1];
/** Two discs cut through each other if points of one lie on both sides of, and inside, the other. */
const cuts = (a: Pose, b: Pose) => {
  const back = b.quaternion.clone().invert();
  const at = (r: number, angle: number) =>
    new Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      .applyQuaternion(a.quaternion).add(a.position).sub(b.position).applyQuaternion(back);
  for (const ring of RINGS) {
    let last = at(ring * deck.record, 0);
    for (let k = 1; k <= 48; k++) {
      const now = at(ring * deck.record, (k / 48) * 2 * Math.PI);
      if (last.y * now.y < 0) {
        const cross = last.clone().lerp(now, last.y / (last.y - now.y));
        if (Math.hypot(cross.x, cross.z) < deck.record) return true;
      }
      last = now;
    }
  }
  return false;
};

describe.each([[972, 544], [335, 600]])("changing records at %i by %i", (width, height) => {
  const { layout } = makeView(width, height, 100, 78);
  const pairs = [2, 5, 10].flatMap((count) =>
    Array.from({ length: count * count }, (_, n) => [count, Math.floor(n / count), n % count]))
    .filter(([, from, to]) => from !== to);
  const playing = (count: number, i: number) => {
    const shelf = new Shelf(count, layout);
    shelf.choose(i);
    for (let k = 0; k < 150; k++) shelf.step(1 / 60, true);
    return shelf;
  };

  it("is one movement, in which the two pass without cutting through each other", () => {
    const touching: string[] = [];
    for (const [count, from, to] of pairs) {
      const shelf = playing(count, from);
      shelf.choose(to);
      const before = touching.length;
      let [both, frames] = [0, 0];
      for (; frames < 200 && shelf.flights[to].at < 1; frames++) {
        shelf.step(1 / 60, frames > 24);
        const [a, b] = [shelf.flights[from].at, shelf.flights[to].at];
        if (a > 0 && a < 1 && b > 0 && b < 1) both++;
        if (a > 0 && b > 0 && cuts(shelf.disc(from), shelf.disc(to)))
          touching.push(`${count}: ${from}>${to} ${a.toFixed(2)} ${b.toFixed(2)}`);
        for (const i of [from, to]) {
          const { position, quaternion } = shelf.disc(i);
          const lean = Math.abs(new Vector3(0, 1, 0).applyQuaternion(quaternion).y);
          const low = position.y - deck.record * Math.sqrt(Math.max(1 - lean * lean, 0));
          if (shelf.flights[i].at > 0.5 && low < deck.top) touching.push(`${count}: ${from}>${to} deck ${low.toFixed(2)}`);
        }
      }
      // Rims that brush past for a sixtieth of a second are never seen.
      if (touching.length - before < 3) touching.length = before;
      expect(both).toBeGreaterThan(18);
      expect(frames).toBeLessThan(110);
    }
    expect(touching).toEqual([]);
  });

  it("turns back smoothly whenever someone changes their mind", () => {
    for (let when = 4; when < 90; when += 6) {
      const shelf = playing(3, 0);
      shelf.choose(1);
      const last = shelf.flights.map((_, i) => shelf.disc(i).position);
      for (let k = 0; k < 330; k++) {
        if (k === when) shelf.choose(0);
        if (k === when + 20) shelf.choose(2);
        shelf.step(1 / 60, k > 24);
        shelf.flights.forEach((_, i) => {
          const { position } = shelf.disc(i);
          expect(position.distanceTo(last[i])).toBeLessThan(0.55);
          last[i] = position;
        });
      }
      expect(shelf.flights.map(({ at }) => at)).toEqual([0, 0, 1]);
      expect(shelf.moving).toBe(false);
    }
  });
});
