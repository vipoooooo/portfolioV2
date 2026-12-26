import {
  Group,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  type Object3D,
} from "three";
import { paint } from "../player/looks";
import type { Panel } from "./controls";
import { makeDials } from "./dial";
import type { Materials } from "./model";
import { SIZES, type LayoutName } from "./parts";
import { FACE, panelFor, type PartName } from "./places";
import { nearRoom } from "./shaders";
import { makeSign } from "./sign";
import { makeKit, PUSH } from "./solid";

/** What the tiny button is for. */
export interface Meaning {
  /** The booth fills the window. */
  full: boolean;
}

/** Everything that can be done, as parts of the machine; see `PANELS`. */
export const makePanel = (layout: LayoutName, materials: Materials, alone: boolean) => {
  const kit = makeKit(materials);
  const { put, keep } = kit;
  const { boards, signs: glasses, dials, save, all, keys, maker } = panelFor(layout, alone);
  const { face } = SIZES[layout];
  const objects: Object3D[] = boards.flatMap(({ area, screws }) => kit.board(area, screws, FACE));
  /** What moves when a part is pushed, and how far it can. */
  const movers: { name: PartName; thing: Object3D; from: number; deep: number }[] = [];
  const moves = (name: PartName, thing: Object3D, deep = PUSH) => {
    movers.push({ name, thing, from: thing.position.z, deep });
    objects.push(thing);
  };

  const signs = glasses.map((glass) => makeSign(kit, glass, FACE));
  const dial = makeDials(kit, dials);
  objects.push(...signs.flatMap(({ objects }) => objects), ...dial.objects);

  // The big button also stops. For as long as it does, a red light burns around it.
  const [bx, by, r] = SIZES[layout].button;
  const halo = keep(paint(256, 256, (pen) => {
    // Its ring of teeth ends at 128 / 1.5 dots.
    const glow = pen.createRadialGradient(128, 128, 82, 128, 128, 128);
    glow.addColorStop(0, "rgba(214,20,6,0)");
    glow.addColorStop(0.06, "rgba(226,26,8,.95)");
    glow.addColorStop(0.34, "rgba(214,20,6,.42)");
    glow.addColorStop(1, "rgba(200,14,4,0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 256, 256);
  }));
  const shine = keep(new MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, toneMapped: false }));
  const around = 2 * 1.5 * (r + 0.15);
  objects.push(put(new PlaneGeometry(around, around), shine, bx, by, face + 0.004));

  // Wide keys of milky plastic, each with a lamp behind it.
  const milk = [save, all].map(() => keep(nearRoom(new MeshPhysicalMaterial({
    color: "#cfc3ae", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: "#ffd9a0", emissiveIntensity: 0,
  }), 0.02)));
  [save, all].forEach(({ area: [x, y, wide, high], word, size }, i) => {
    const plastic = new Group();
    plastic.add(put(kit.slab(kit.box(wide, high, 0.06), 0.11, 0.035), milk[i], 0, 0, 0, true), kit.letters(word, size, 0, 0, 0.11));
    plastic.position.set(x, y, FACE);
    objects.push(
      put(kit.window(wide + 0.03, high + 0.03, 0.07, 0.06), kit.rim, x, y, FACE, true),
      put(new PlaneGeometry(wide + 0.03, high + 0.03), kit.black, x, y, FACE + 0.002)
    );
    moves(i ? "all" : "save", plastic, 0.06);
  });

  /** Words that only stand there at some times. */
  const labels: { thing: Object3D; when: (now: Meaning) => boolean }[] = [];
  for (const { x, y, r, words, size } of keys) {
    const pin = kit.knob(x, y, FACE, r, kit.steel);
    objects.push(...pin.still);
    moves("key", pin.top);
    const word = (text: string) => kit.letters(text, size, x + r + 0.09, y, FACE, { left: true });
    const [page, back] = words.map(word);
    labels.push({ thing: page, when: ({ full }) => !full }, { thing: back, when: ({ full }) => full });
  }
  objects.push(...labels.map(({ thing }) => thing), kit.painted("Manufactured by Viphou", maker.size, maker.x, maker.y, maker.strong));

  const mean = (now: Meaning) => {
    for (const { thing, when } of labels) thing.visible = when(now);
  };
  mean({ full: false });

  return {
    objects,
    say: (text: string) => signs.forEach(({ say }) => say(text)),
    mean,
    setFilm: dial.write,
    /** `dark` is how dark the room is. */
    set: ({ knob, pushed, stop, save, all }: Panel, dark: number) => {
      dial.set(knob, dark);
      for (const { name, thing, from, deep } of movers) thing.position.z = from - deep * (pushed[name] ?? 0);
      kit.boards.emissiveIntensity = 0.13 * dark;
      shine.opacity = stop;
      [save, all].forEach((lit, i) => (milk[i].emissiveIntensity = lit * (0.75 - 0.05 * dark)));
    },
    dispose: kit.dispose,
  };
};
