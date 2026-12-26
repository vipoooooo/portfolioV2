import {
  CanvasTexture,
  CircleGeometry,
  ExtrudeGeometry,
  Group,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
  type Object3D,
} from "three";
import { FILMS } from "./films";
import type { PANELS } from "./places";
import { nearRoom } from "./shaders";
import type { Kit } from "./solid";

const TEETH = 44;
/** The edge of the knob, with fine teeth for the fingers. */
const toothed = (r: number) => {
  const shape = new Shape();
  const steps = TEETH * 8;
  for (let i = 0; i <= steps; i++) {
    const turn = (i / steps) * 2 * Math.PI;
    const far = r * (1 - 0.035 * (0.5 - 0.5 * Math.cos(turn * TEETH)) ** 0.7);
    shape[i ? "lineTo" : "moveTo"](Math.cos(turn) * far, Math.sin(turn) * far);
  }
  return shape;
};

/** The dial for the film: a knob, a mark for every film, and a lit label with its name. */
export const makeDials = (kit: Kit, places: (typeof PANELS)["wide"]["dials"]) => {
  const { put, keep } = kit;
  const cap = keep(nearRoom(new MeshStandardMaterial({ color: "#e6e0d8", metalness: 1, roughness: 0.4 }), 0.06));
  const red = keep(new MeshStandardMaterial({ color: "#d3160c", roughness: 0.4, emissive: "#d3160c", emissiveIntensity: 0.15 }));
  // Every dial shows the same film, so they share one picture of its name.
  const sheet = document.createElement("canvas");
  const [, , wide, high] = places[0].label;
  [sheet.width, sheet.height] = [Math.round(wide * 420), Math.round(high * 420)];
  const picture = keep(new CanvasTexture(sheet));
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 16;
  const lit = keep(new MeshBasicMaterial({ map: picture, toneMapped: false }));

  const knobs: Group[] = [];
  const objects: Object3D[] = places.flatMap(({ x, y, r, label, face }) => {
    const knob = new Group();
    const mark = put(new PlaneGeometry(0.042, r * 0.46), red, 0, r * 0.52, 0.186);
    knob.add(
      put(new ExtrudeGeometry(toothed(r), { depth: 0.13, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 1 }), kit.rim, 0, 0, 0.02, true),
      put(new ExtrudeGeometry(kit.disc(r * 0.8), { depth: 0.015, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 4, curveSegments: 48 }), cap, 0, 0, 0.15, true),
      mark
    );
    knob.position.set(x, y, face);
    knobs.push(knob);
    const marks = FILMS.map((_, i) => {
      const turn = (-i / FILMS.length) * 2 * Math.PI;
      const line = put(new PlaneGeometry(0.018, 0.055), kit.black, x - Math.sin(turn) * r * 1.24, y + Math.cos(turn) * r * 1.24, face + 0.0015);
      line.rotation.z = turn;
      return line;
    });
    return [
      knob,
      put(new CircleGeometry(r * 1.05, 64), kit.black, x, y, face + 0.003),
      ...marks,
      put(kit.window(wide, high, 0.05, 0.025), kit.rim, label[0], label[1], face, true),
      put(new PlaneGeometry(wide, high), lit, label[0], label[1], face + 0.002),
    ];
  });

  const write = (text: string) => {
    const pen = sheet.getContext("2d");
    if (!pen) return;
    const { width: W, height: H } = sheet;
    const glow = pen.createRadialGradient(W / 2, H * 0.55, H * 0.2, W / 2, H / 2, W * 0.62);
    for (const [at, tone] of [[0, "#fff4dc"], [0.6, "#fbe2b6"], [1, "#d9a968"]] as const) glow.addColorStop(at, tone);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, W, H);
    // The frame keeps a little light away.
    const shade = pen.createLinearGradient(0, 0, 0, H * 0.3);
    shade.addColorStop(0, "rgba(60,25,5,.5)");
    shade.addColorStop(1, "rgba(60,25,5,0)");
    pen.fillStyle = shade;
    pen.fillRect(0, 0, W, H * 0.3);
    pen.fillStyle = "#1c120b";
    pen.font = `600 ${H * 0.56}px "Funnel Display", Inter, sans-serif`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.letterSpacing = `${H * 0.05}px`;
    pen.fillText(text.toUpperCase(), W / 2 + H * 0.025, H * 0.54);
    picture.needsUpdate = true;
  };

  return {
    objects,
    write: (film: number) => write(FILMS[film].name),
    /** `turn` is how far the knob is turned, `dark` how dark the room is. */
    set: (turn: number, dark: number) => {
      for (const knob of knobs) knob.rotation.z = turn;
      lit.color.setScalar(0.9 - 0.12 * dark);
    },
  };
};
