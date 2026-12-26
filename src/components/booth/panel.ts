import {
  AdditiveBlending,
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
  const { boards, sign: glass, dials, stop, save, keys, maker, again, glide } = panelFor(layout, alone);
  const { face } = SIZES[layout];
  const [under, ...others] = boards.map(({ area, screws }) => kit.board(area, screws, FACE));
  const objects: Object3D[] = others.flat();
  /** The sign and all that is on its plate: on phones it moves along to the tray. */
  const slide = new Group();
  /** What moves when a part is pushed, and how far it can. */
  const movers: { name: PartName; thing: Object3D; from: number; deep: number }[] = [];
  const moves = (name: PartName, thing: Object3D, deep = PUSH, on?: Group) => {
    movers.push({ name, thing, from: thing.position.z, deep });
    if (on) on.add(thing);
    else objects.push(thing);
  };

  const sign = makeSign(kit, glass, FACE);
  slide.add(...under, ...sign.objects);
  const dial = makeDials(kit, dials);
  objects.push(slide, ...dial.objects);

  // Stop: a small red lens, with a lamp in it for as long as it can be used.
  const red = keep(nearRoom(new MeshPhysicalMaterial({
    color: "#5a0a05", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, emissive: "#ff2010", emissiveIntensity: 0,
  }), 0.02));
  const lens = kit.knob(stop.x, stop.y, face, stop.r, red);
  objects.push(...lens.still, kit.letters("STOP", 0.17, stop.x + 0.21, stop.y, face, { left: true }));
  moves("stop", lens.top);
  const halo = keep(paint(128, 128, (pen) => {
    const glow = pen.createRadialGradient(64, 64, 12, 64, 64, 64);
    glow.addColorStop(0, "rgba(255,60,30,.6)");
    glow.addColorStop(0.4, "rgba(255,50,25,.22)");
    glow.addColorStop(1, "rgba(255,40,20,0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 128, 128);
  }));
  const shine = keep(new MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
  objects.push(put(new PlaneGeometry(0.8, 0.8), shine, stop.x, stop.y, face + 0.09));

  // Save: a wide key of milky plastic, with a lamp behind it.
  const milk = keep(nearRoom(new MeshPhysicalMaterial({
    color: "#cfc3ae", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: "#ffd9a0", emissiveIntensity: 0,
  }), 0.02));
  const [x, y, wide, high] = save.area;
  const plastic = new Group();
  plastic.add(put(kit.slab(kit.box(wide, high, 0.06), 0.11, 0.035), milk, 0, 0, 0, true), kit.letters(save.word, save.size, 0, 0, 0.11));
  plastic.position.set(x, y, FACE);
  objects.push(
    put(kit.window(wide + 0.03, high + 0.03, 0.07, 0.06), kit.rim, x, y, FACE, true),
    put(new PlaneGeometry(wide + 0.03, high + 0.03), kit.black, x, y, FACE + 0.002)
  );
  moves("save", plastic, 0.06);

  /** Words that only stand there at some times. */
  const signs: { thing: Object3D; when: (now: Meaning) => boolean }[] = [];
  for (const { x, y, r, words, size } of keys) {
    const pin = kit.knob(x, y, FACE, r, kit.steel);
    slide.add(...pin.still);
    moves("key", pin.top, PUSH, slide);
    const word = (text: string) => kit.letters(text, size, x + r + 0.09, y, FACE, { left: true });
    const [page, back] = words.map(word);
    signs.push({ thing: page, when: ({ full }) => !full }, { thing: back, when: ({ full }) => full });
  }
  // `add` without anything would complain.
  if (signs.length) slide.add(...signs.map(({ thing }) => thing));
  objects.push(kit.painted("Manufactured by Viphou", maker.size, maker.x, maker.y, maker.strong));

  if (again) {
    const dome = kit.knob(again.x, again.y, FACE, again.r, materials.button);
    objects.push(...dome.still, kit.letters("4 MORE", 0.17, again.x, again.low, FACE));
    moves("button", dome.top);
  }

  const mean = (now: Meaning) => {
    for (const { thing, when } of signs) thing.visible = when(now);
  };
  mean({ full: false });

  return {
    objects,
    say: sign.say,
    mean,
    setFilm: dial.write,
    /** `dark` is how dark the room is, `focus` as in `Show`. */
    set: ({ knob, pushed, stop, save }: Panel, dark: number, focus: number) => {
      slide.position.y = glide * focus;
      dial.set(knob, dark);
      for (const { name, thing, from, deep } of movers) thing.position.z = from - deep * (pushed[name] ?? 0);
      kit.boards.emissiveIntensity = 0.13 * dark;
      red.emissiveIntensity = 1.1 * stop;
      shine.opacity = stop * (0.8 + 0.4 * dark);
      milk.emissiveIntensity = save * (0.75 - 0.05 * dark);
    },
    dispose: kit.dispose,
  };
};
