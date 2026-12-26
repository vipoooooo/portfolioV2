import { Object3D, Vector3, type PerspectiveCamera } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RecordInfo } from "../../data/records.data";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { setNight } from "../../theme/night";
import deck from "./deck.json";
import type { Files } from "./model";
import { startScene } from "./scene";
import type { Sound } from "./sound";
import type { Show } from "./stage";
import { makeView, type Layout } from "./view";

const SIZE = { width: 1000, height: 600 };
/** Everything but the drawing, which needs a graphics card. */
const stage = vi.hoisted(() => ({ now: null as unknown }));
interface Seen {
  camera: PerspectiveCamera;
  layout: Layout;
  show: Show;
  arm: Object3D;
}
const seen = () => stage.now as Seen;
vi.mock("./stage", () => ({
  makeStage: () => {
    const now = { arm: new Object3D() } as Seen;
    stage.now = now;
    now.arm.rotation.order = "YXZ";
    return {
      arm: now.arm,
      get camera() {
        return now.camera;
      },
      fit: (width: number, height: number, above: number, below: number) => {
        Object.assign(now, makeView(width, height, above, below));
        const [dx, dz] = now.layout.deck;
        now.arm.position.set(dx + deck.pivot[0], deck.armUp, dz - deck.pivot[1]);
        return now.layout;
      },
      warm: async (_night: boolean, show: () => void) => show(),
      onPicture: () => ({ x: 0, y: 0 }),
      draw: (show: Show) => {
        now.show = show;
        now.arm.rotation.y = -show.machine.swing;
        now.arm.updateMatrixWorld();
      },
      dispose: vi.fn(),
    };
  },
}));

const records: RecordInfo[] = ["a", "b", "c"].map((id) => ({
  id, title: id, artist: id, paper: "#000", ink: "#fff",
}));
const song = { sides: [new Float32Array(10)], rate: 1, seconds: 30 };
const makeSound = () => ({
  unlock: vi.fn(), load: vi.fn<Sound["load"]>().mockResolvedValue(song), use: vi.fn(), seek: vi.fn(),
  turn: vi.fn(), setVolume: vi.fn(), noise: vi.fn(), stop: vi.fn(),
});

let canvas: HTMLCanvasElement;
let sound: ReturnType<typeof makeSound>;
let scene: ReturnType<typeof startScene>;
const onStatus = vi.fn();
const onPoint = vi.fn();
const onVolume = vi.fn();

const start = async (still = false) => {
  scene = startScene({
    canvas, files: {} as Files, records, still, sound, volume: 0.8,
    spare: () => ({ above: 100, below: 70 }), onStatus, onPoint, onVolume,
  });
  await wait(0.05);
};
const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
/** Where a point on the table is on the screen. */
const at = (x: number, y: number, z: number): [number, number] => {
  const p = new Vector3(x, y, z).project(seen().camera);
  return [((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height];
};
const onDeck = ([x, y]: number[], height = deck.top + 0.05) => {
  const [dx, dz] = seen().layout.deck;
  return at(dx + x, height, dz - y);
};
const send = (type: string, [clientX, clientY]: [number, number], pointerType = "mouse") => {
  const event = new MouseEvent(type, { clientX, clientY, button: 0, bubbles: true });
  Object.assign(event, { pointerId: 1, pointerType });
  canvas.dispatchEvent(event);
};
const tap = async (place: [number, number], pointerType?: string) => {
  send("pointerdown", place, pointerType);
  await wait(0.05);
  send("pointerup", place, pointerType);
};
const drag = async (from: [number, number], to: [number, number], seconds = 0.4) => {
  send("pointerdown", from);
  for (let i = 1; i <= 20; i++) {
    await wait(seconds / 20);
    send("pointermove", [from[0] + ((to[0] - from[0]) * i) / 20, from[1] + ((to[1] - from[1]) * i) / 20]);
  }
};
const top = (record: number) => {
  const { shelf } = seen().show;
  const { position, quaternion } = shelf.sleeve(record, 0);
  const { x, y, z } = position.add(new Vector3(0, 3.1, 0).applyQuaternion(quaternion));
  return at(x, y, z);
};
const status = () => onStatus.mock.lastCall?.[0];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout"] });
  stubBrowser();
  vi.stubGlobal("IntersectionObserver", class {
    private tell: (entries: { isIntersecting: boolean }[]) => void;
    constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
      this.tell = tell;
    }
    observe() {
      this.tell([{ isIntersecting: true }]);
    }
    disconnect() {}
  });
  canvas = document.createElement("canvas");
  Object.defineProperties(canvas, {
    clientWidth: { value: SIZE.width }, clientHeight: { value: SIZE.height },
    setPointerCapture: { value: () => {} },
    getBoundingClientRect: { value: () => ({ left: 0, top: 0, right: SIZE.width, bottom: SIZE.height, ...SIZE }) },
  });
  sound = makeSound();
  [onStatus, onPoint, onVolume].forEach((heard) => heard.mockClear());
});
afterEach(() => {
  scene.stop();
  setNight(false);
  vi.useRealTimers();
  restoreBrowser();
});

describe("the record player", () => {
  it("plays a record that is clicked, and pauses on a tap on the vinyl", async () => {
    await start();
    await tap(top(1));
    await wait(6);
    expect(status()).toMatchObject({ record: 1, on: true });
    expect(sound.use).toHaveBeenLastCalledWith(song);
    expect(sound.turn).toHaveBeenLastCalledWith(1, true);
    await tap(onDeck([deck.spindle[0] - 0.9, deck.spindle[1]], deck.discTop));
    await wait(2);
    expect(status()).toMatchObject({ record: 1, on: false });
    expect(sound.turn.mock.lastCall?.[0]).toBe(0);
  });

  it("asks for sound when a finger lifts, because phones refuse it before", async () => {
    await start();
    send("pointerdown", top(1), "touch");
    sound.unlock.mockClear();
    send("pointerup", top(1), "touch");
    expect(sound.unlock).toHaveBeenCalled();
  });

  it("drops the needle where the arm is let go", async () => {
    await start();
    await tap(top(0));
    await wait(6);
    const { machine } = seen().show;
    const before = machine.part;
    const head = new Vector3(0.05, 0, deck.reach - 0.2).applyMatrix4(seen().arm.matrixWorld);
    const [x, y] = at(head.x, head.y, head.z);
    await drag([x, y], [x - 55, y - 20]);
    expect(machine.playing).toBe(false);
    send("pointerup", [x - 55, y - 20]);
    await wait(1.5);
    expect(machine.playing).toBe(true);
    expect(machine.part).toBeGreaterThan(before + 0.2);
    expect(sound.seek.mock.lastCall?.[0]).toBeGreaterThan(6);
  });

  it("scratches: the sound follows the hand, also backwards", async () => {
    await start();
    await tap(top(0));
    await wait(6);
    const [sx, sy] = deck.spindle;
    sound.turn.mockClear();
    await drag(onDeck([sx - 1, sy - 0.5], deck.discTop), onDeck([sx - 1, sy + 0.7], deck.discTop), 0.15);
    const hand = sound.turn.mock.calls.map(([rate]) => rate);
    send("pointerup", onDeck([sx - 1, sy + 0.7], deck.discTop));
    await drag(onDeck([sx - 1, sy + 0.7], deck.discTop), onDeck([sx - 1, sy - 0.5], deck.discTop), 0.3);
    const back = sound.turn.mock.calls.slice(hand.length).map(([rate]) => rate);
    send("pointerup", onDeck([sx - 1, sy - 0.5], deck.discTop));
    expect(Math.max(...hand)).toBeGreaterThan(1.2);
    expect(Math.min(...back)).toBeLessThan(-0.5);
    await wait(2);
    expect(sound.turn).toHaveBeenLastCalledWith(1, true);
  });

  it("takes a record that is carried over, after the old one has left", async () => {
    await start();
    await tap(top(0));
    await wait(6);
    const { x, y, z } = seen().show.shelf.spindle;
    await drag(top(2), at(x, y + 0.9, z));
    send("pointerup", at(x, y + 0.9, z));
    await wait(8);
    expect(status()).toMatchObject({ record: 2, on: true });
    expect(seen().show.shelf.flights.map((flight) => flight.at)).toEqual([0, 0, 1]);
  });

  it.each([0, 1, 2])("leaves every other record in reach while %i plays", async (playing) => {
    await start();
    scene.choose(playing);
    await wait(6);
    for (const other of [0, 1, 2].filter((i) => i !== playing)) {
      send("pointermove", [0, 0]);
      send("pointermove", top(other));
      expect(onPoint.mock.lastCall?.[0]?.thing).toEqual({ kind: "sleeve", record: other });
    }
  });

  it("changes the record with the keys on the deck, around the end of the crate", async () => {
    await start();
    await tap(onDeck(deck.next));
    await wait(6);
    expect(status()).toMatchObject({ record: 0, on: true });
    send("pointerdown", onDeck(deck.back), "touch");
    await wait(0.2);
    expect(seen().show.pressed).toMatchObject({ start: 0, next: 0 });
    expect(seen().show.pressed.back).toBeGreaterThan(0.5);
    send("pointerup", onDeck(deck.back), "touch");
    await wait(8);
    expect(seen().show.pressed.back).toBe(0);
    expect(status()).toMatchObject({ record: 2, on: true });
    await tap(onDeck(deck.next), "touch");
    await wait(8);
    expect(status()).toMatchObject({ record: 0, on: true });
  });

  it("begins with the last record when back is the first thing pressed", async () => {
    await start();
    // The arm rests right behind these keys and must not take the tap.
    expect(seen().show.machine.swing).toBeCloseTo(deck.parked, 3);
    await tap(onDeck(deck.back), "touch");
    await wait(6);
    expect(status()).toMatchObject({ record: 2, on: true });
  });

  it("shows all the records when a finger taps the crate, and plays the one picked", async () => {
    await start();
    await tap(top(2), "touch");
    await wait(0.05);
    expect(status()).toMatchObject({ record: null, browsing: 2 });
    await wait(1.5);
    const { row } = seen().show;
    expect([row.open, row.place]).toEqual([1, 2]);
    expect(vi.getTimerCount()).toBe(0);

    scene.look(0.4);
    await wait(0.1);
    expect(seen().show.row.place).toBe(0.4);
    // The deck lies in the dark now.
    await tap(onDeck(deck.start), "touch");
    expect(status()).toMatchObject({ record: null, browsing: 2 });

    scene.leaveRow(1);
    await wait(0.05);
    expect(status()).toMatchObject({ record: 1, on: true, browsing: null });
    await wait(7);
    expect(seen().show.row.open).toBe(0);
    expect(status()).toMatchObject({ record: 1, on: true });
  });

  it("opens the row at the record that is on, from the wood, and lets it play on", async () => {
    await start();
    scene.choose(1);
    await wait(6);
    const [cx, cz] = seen().layout.crate;
    const wood = at(cx, 0.3, cz + deck.crate[1] / 2);
    send("pointermove", wood);
    expect(onPoint.mock.lastCall?.[0].thing).toEqual({ kind: "crate" });
    await tap(wood);
    await wait(0.05);
    expect(status()).toMatchObject({ record: 1, on: true, browsing: 1 });
    await wait(1.5);
    scene.leaveRow();
    await wait(2);
    expect(seen().show.row.open).toBe(0);
    expect(status()).toMatchObject({ record: 1, on: true, browsing: null });
  });

  it("does not open when a finger only scrolls past the crate", async () => {
    await start();
    const [x, y] = top(1);
    send("pointerdown", [x, y], "touch");
    send("pointermove", [x, y - 30], "touch");
    send("pointercancel", [x, y - 30], "touch");
    await wait(0.5);
    expect(seen().show.row.open).toBe(0);
  });

  describe("while one record makes room for another", () => {
    const flights = () => seen().show.shelf.flights.map(({ at }) => at);
    const swapping = async () => {
      await start();
      scene.choose(0);
      await wait(6);
      scene.choose(1);
      await wait(0.75);
      expect(flights()[0]).toBeGreaterThan(0);
      expect(flights()[0]).toBeLessThan(1);
      expect(flights()[1]).toBeGreaterThan(0.4);
    };

    it("keeps the platter turning and the button on, and plays within three seconds", async () => {
      await swapping();
      expect(seen().show.on).toBe(true);
      expect(seen().show.machine.platter.rate).toBeCloseTo(1, 2);
      await wait(2);
      expect(seen().show.machine.playing).toBe(true);
      expect(status()).toMatchObject({ record: 1, on: true });
    });

    it("can be paused halfway: the record still lands, but stays silent", async () => {
      await swapping();
      await tap(onDeck(deck.start));
      await wait(5);
      expect(flights()).toEqual([0, 1, 0]);
      expect(status()).toMatchObject({ record: 1, on: false });
      expect(seen().show.machine.swing).toBeCloseTo(deck.parked, 3);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("turns round when the first one is wanted after all", async () => {
      await swapping();
      scene.choose(0);
      await wait(5);
      expect(flights()).toEqual([1, 0, 0]);
      expect(status()).toMatchObject({ record: 0, on: true });
      expect(seen().show.machine.playing).toBe(true);
    });

    it("keeps up with someone who presses next again and again", async () => {
      await start();
      for (let i = 0; i < 8; i++) {
        await tap(onDeck(deck.next), "touch");
        await wait(0.3);
      }
      await wait(6);
      expect(flights()).toEqual([0, 1, 0]);
      expect(status()).toMatchObject({ record: 1, on: true });
    });

    it("swaps straight out of the row, while the sleeves are still flying home", async () => {
      await start();
      scene.choose(0);
      await wait(6);
      scene.browse(1);
      await wait(1.8);
      const { shelf } = seen().show;
      const cover = shelf.sleeveNow(1).position;
      const peeking = shelf.disc(1).position;
      sound.noise.mockClear();
      scene.leaveRow(1);
      await wait(0.02);
      // It sets off from where it was looking out, not from the crate.
      expect(shelf.disc(1).position.distanceTo(peeking)).toBeLessThan(1.2);
      expect(shelf.sleeveNow(1).position.distanceTo(cover)).toBeLessThan(0.1);
      let together = 0;
      let last = shelf.flights.map((_, i) => shelf.disc(i).position);
      for (let i = 0; i < 90; i++) {
        await wait(1 / 60);
        const now = shelf.flights.map((_, k) => shelf.disc(k).position);
        now.slice(0, 2).forEach((place, k) => {
          if (flights()[k] > 0) expect(place.distanceTo(last[k])).toBeLessThan(1);
        });
        last = now;
        const [old, next] = flights();
        if (old > 0 && old < 1 && next > 0 && next < 1 && seen().show.row.open > 0) together++;
      }
      expect(together).toBeGreaterThan(15);
      await wait(2);
      expect(flights()).toEqual([0, 1, 0]);
      expect(seen().show.row.open).toBe(0);
      expect(status()).toMatchObject({ record: 1, on: true });
    });

    it("lets a record that is carried over hover until the other has left", async () => {
      await start();
      scene.choose(0);
      await wait(6);
      const { spindle } = seen().show.shelf;
      await drag(top(2), at(spindle.x, 2, spindle.z));
      send("pointerup", at(spindle.x, 2, spindle.z));
      await wait(0.1);
      expect(flights()[2]).toBeGreaterThan(0.5);
      await wait(5);
      expect(flights()).toEqual([0, 0, 1]);
      expect(status()).toMatchObject({ record: 2, on: true });
    });
  });

  it("says so when a song cannot be loaded, and brings the arm back", async () => {
    sound.load.mockRejectedValue(new Error("gone"));
    await start();
    await tap(top(0));
    await wait(6);
    expect(status()).toMatchObject({ record: 0, on: false, failed: true });
    expect(seen().show.machine.swing).toBeCloseTo(deck.parked, 3);
  });

  it("changes speed and volume by hand", async () => {
    await start();
    await tap(onDeck(deck.speed));
    await wait(0.2);
    expect(status()).toMatchObject({ speed: 45 });
    const [x, y, long] = deck.fader;
    await drag(onDeck([x, y], deck.top + 0.08), onDeck([x, y - long], deck.top + 0.08));
    send("pointerup", onDeck([x, y - long]));
    expect(onVolume).toHaveBeenLastCalledWith(0);
    expect(sound.setVolume).toHaveBeenLastCalledWith(0);
  });

  it("plays on to the next record, and from the last to the first", async () => {
    await start();
    scene.choose(1);
    await wait(6);
    expect(status()).toMatchObject({ record: 1, on: true });
    await wait(36);
    expect(status()).toMatchObject({ record: 2, on: true });
    expect(seen().show.machine.playing).toBe(true);
    await wait(36);
    expect(status()).toMatchObject({ record: 0, on: true });
  });

  it("goes on to the next record in a hidden tab, where pictures stop", async () => {
    await start();
    scene.choose(0);
    await wait(6);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    vi.stubGlobal("requestAnimationFrame", () => 1);
    document.dispatchEvent(new Event("visibilitychange"));
    await wait(36);
    expect(status()).toMatchObject({ record: 1, on: true });
    hidden.mockRestore();
  });

  it("does not wake up again once the page has gone", async () => {
    let gone!: (error: Error) => void;
    sound.load.mockReturnValue(new Promise((_, fail) => (gone = fail)));
    await start();
    scene.choose(0);
    await wait(4);
    scene.toggle();
    await wait(4);
    // Asleep, but still waiting for the song.
    expect(vi.getTimerCount()).toBe(0);
    scene.stop();
    gone(new Error("offline"));
    await wait(0.1);
    expect(vi.getTimerCount()).toBe(0);
  });

  describe("when the light goes out", () => {
    const light = () => {
      const { dark, lamp } = seen().show;
      return [dark, lamp];
    };

    it("turns dark, then the lamps come on, and then it rests", async () => {
      await start();
      expect(light()).toEqual([0, 0]);
      setNight(true);
      await wait(0.32);
      expect(light()[0]).toBeGreaterThan(0.95);
      expect(light()[1]).toBeLessThan(0.3);
      await wait(1);
      expect(light()).toEqual([1, 1]);
      expect(vi.getTimerCount()).toBe(0);
      setNight(false);
      await wait(1);
      expect(light()).toEqual([0, 0]);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("is dark from the start when it already is night", async () => {
      setNight(true);
      await start();
      expect(light()).toEqual([1, 1]);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("lets the music play on, also while a record is changed", async () => {
      await start();
      scene.choose(0);
      await wait(6);
      sound.turn.mockClear();
      sound.use.mockClear();
      sound.seek.mockClear();
      setNight(true);
      await wait(1.2);
      expect(sound.turn.mock.calls.every(([rate, playing]) => rate === 1 && playing)).toBe(true);
      expect(sound.use).not.toHaveBeenCalled();
      expect(sound.seek).not.toHaveBeenCalled();
      scene.choose(1);
      await wait(0.5);
      setNight(false);
      await wait(5);
      expect(light()).toEqual([0, 0]);
      expect(status()).toMatchObject({ record: 1, on: true });
      expect(seen().show.machine.playing).toBe(true);
    });

    it("changes in one go without motion, and not at all once the page has gone", async () => {
      await start(true);
      setNight(true);
      await wait(0.05);
      expect(light()).toEqual([1, 1]);
      scene.stop();
      setNight(false);
      await wait(0.5);
      expect(light()).toEqual([1, 1]);
    });
  });

  it("rests when nothing moves, and skips the trip without motion", async () => {
    await start(true);
    scene.choose(1);
    await wait(0.1);
    expect(seen().show.shelf.flights[1].at).toBe(1);
    expect(seen().show.machine.playing).toBe(true);
    scene.toggle();
    await wait(3);
    expect(vi.getTimerCount()).toBe(0);
    scene.browse();
    await wait(0.05);
    expect(seen().show.row.open).toBe(1);
    scene.leaveRow(2);
    await wait(0.1);
    expect(seen().show.row.open).toBe(0);
    expect(status()).toMatchObject({ record: 2, on: true });
  });
});
