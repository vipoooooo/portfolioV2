import {
  Group,
  MeshPhysicalMaterial,
  PlaneGeometry,
  type Object3D,
} from "three";
import type { Panel } from "./controls";
import { makeDial } from "./dial";
import type { Materials } from "./model";
import type { LayoutName } from "./parts";
import { FACE, PANELS, type PartName } from "./places";
import { nearRoom } from "./shaders";
import { makeSign } from "./sign";
import { makeKit, PUSH } from "./solid";

/** Everything that can be done, as parts of the machine; see `PANELS`. */
export const makePanel = (layout: LayoutName, materials: Materials) => {
  const kit = makeKit(materials);
  const { put, keep } = kit;
  const { boards, signs: glasses, dial: place, save, maker } = PANELS[layout];
  const objects: Object3D[] = boards.flatMap(({ area, screws }) => kit.board(area, screws, FACE));
  /** What moves when a part is pushed, and how far it can. */
  const movers: { name: PartName; thing: Object3D; from: number; deep: number }[] = [];
  const moves = (name: PartName, thing: Object3D, deep = PUSH) => {
    movers.push({ name, thing, from: thing.position.z, deep });
    objects.push(thing);
  };

  const signs = glasses.map((glass) => makeSign(kit, glass, FACE));
  const dial = makeDial(kit, place);
  objects.push(...signs.flatMap(({ objects }) => objects), ...dial.objects);

  // A wide key of milky plastic with a lamp behind it.
  const milk = keep(nearRoom(new MeshPhysicalMaterial({
    color: "#cfc3ae", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: "#ffd9a0", emissiveIntensity: 0,
  }), 0.02));
  const [kx, ky, wide, high] = save.area;
  const plastic = new Group();
  plastic.add(put(kit.slab(kit.box(wide, high, 0.06), 0.11, 0.035), milk, 0, 0, 0, true), kit.letters(save.word, save.size, 0, 0, 0.11));
  plastic.position.set(kx, ky, FACE);
  objects.push(
    put(kit.window(wide + 0.03, high + 0.03, 0.07, 0.06), kit.rim, kx, ky, FACE, true),
    put(new PlaneGeometry(wide + 0.03, high + 0.03), kit.black, kx, ky, FACE + 0.002)
  );
  moves("save", plastic, 0.06);

  objects.push(kit.painted("Manufactured by Viphou", maker.size, maker.x, maker.y, maker.strong));

  return {
    objects,
    say: (text: string) => signs.forEach(({ say }) => say(text)),
    setFilm: dial.write,
    /** `dark` is how dark the room is. */
    set: ({ knob, pushed, save }: Panel, dark: number) => {
      dial.set(knob, dark);
      for (const { name, thing, from, deep } of movers) thing.position.z = from - deep * (pushed[name] ?? 0);
      kit.boards.emissiveIntensity = 0.13 * dark;
      milk.emissiveIntensity = save * (0.75 - 0.05 * dark);
    },
    dispose: kit.dispose,
  };
};
