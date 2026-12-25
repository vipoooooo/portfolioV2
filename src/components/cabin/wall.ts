import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import type { LayoutName } from "../booth/parts";
import { makeChance } from "../player/looks";
import { develop, PRINTS, type Design, type Photo, type Shape } from "./design";
import { drawPrint } from "./draw";
import { SIZES } from "./parts";

/** Prints on paper of two or four by six inches, a little larger than real. */
const ONE = 1.17 * (0.254 / 300);
export const sizeOf = (shape: Shape) => [PRINTS[shape].width * ONE, PRINTS[shape].height * ONE];

const DESIGNS: Design[] = [
  { shape: "strip", frame: "white", film: "mono", sticker: "none" },
  { shape: "strip", frame: "black", film: "mono", sticker: "none" },
  { shape: "strip", frame: "pink", film: "colour", sticker: "hearts" },
  { shape: "strip", frame: "butter", film: "warm", sticker: "smiles" },
  { shape: "strip", frame: "sky", film: "cool", sticker: "none" },
  { shape: "strip", frame: "red", film: "colour", sticker: "stars" },
  { shape: "card", frame: "white", film: "colour", sticker: "none" },
  { shape: "card", frame: "lilac", film: "colour", sticker: "hearts" },
  { shape: "card", frame: "white", film: "mono", sticker: "checks" },
  { shape: "post", frame: "white", film: "colour", sticker: "stars" },
  { shape: "post", frame: "green", film: "warm", sticker: "none" },
];
/** Prints next to each other in one picture, this many times smaller. */
const SMALL = 5;
const [WIDE, HIGH] = [1024, 1024];

export interface Sheet {
  canvas: HTMLCanvasElement;
  places: { x: number; y: number; w: number; h: number }[];
}

/** Lets the page go on before the next photo. */
const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * All kinds of prints in one picture, and where in it each of them is. That is
 * more than forty photos, so they are developed one by one: all at once would
 * hold up a phone for a second.
 */
export const drawSheet = async (samples: HTMLCanvasElement[], day: string): Promise<Sheet> => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [WIDE, HIGH];
  const pen = canvas.getContext("2d");
  let [x, y, row] = [4, 4, 0];
  const places: Sheet["places"] = [];
  for (const [k, design] of DESIGNS.entries()) {
    const { width, height } = PRINTS[design.shape];
    const [w, h] = [width / SMALL, height / SMALL];
    if (x + w > WIDE) [x, y, row] = [4, y + row + 6, 0];
    places.push({ x, y, w, h });
    if (pen) {
      const photos: Photo[] = [];
      for (let i = 0; i < 4; i++) {
        photos.push(develop(samples[(k * 3 + i) % samples.length], design.film));
        await breathe();
      }
      pen.save();
      pen.translate(x, y);
      pen.scale(1 / SMALL, 1 / SMALL);
      drawPrint(pen, design, photos, day);
      pen.restore();
    }
    x += w + 6;
    row = Math.max(row, h);
  }
  return { canvas, places };
};

/** Many flat pieces as one shape: the corners of each, and of its picture. */
const flats = (pieces: { x: number; y: number; z: number; w: number; h: number; turn: number; on: number[] }[]) => {
  const shape = new BufferGeometry();
  const [points, picture, faces]: number[][] = [[], [], []];
  pieces.forEach(({ x, y, z, w, h, turn, on: [u0, v0, u1, v1] }, i) => {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [px, py] = [(sx * w) / 2, (sy * h) / 2];
      points.push(x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn), z);
      picture.push(sx < 0 ? u0 : u1, sy < 0 ? v0 : v1);
    }
    faces.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
  });
  shape.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  shape.setAttribute("uv", new BufferAttribute(new Float32Array(picture), 2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
};

/** A soft dark spot with soft edges, for what lies just above the steel. */
export const makeSoft = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d");
  if (pen) {
    const picture = pen.createImageData(64, 64);
    const fade = (at: number) => Math.min(Math.max((31.5 - Math.abs(at - 31.5)) / 13, 0), 1);
    for (let i = 0; i < 64 * 64; i++) {
      const dark = fade(i % 64) * fade(Math.floor(i / 64));
      picture.data[i * 4 + 3] = 255 * dark * dark * (3 - 2 * dark);
    }
    pen.putImageData(picture, 0, 0);
  }
  return new CanvasTexture(canvas);
};

/** Where the visitor's own print is stuck, in front of all others. */
export const OWN: Record<LayoutName, [x: number, y: number, turn: number, size: number]> = {
  wide: [-SIZES.wide.door - 2.35, 1.35, 0.07, 1.75], tall: [-SIZES.tall.door - 0.98, 2.2, 0.08, 1.15],
};

/** The prints that visitors before left on the steel. */
export const makePrints = (layout: LayoutName, { canvas, places }: Sheet, soft: CanvasTexture) => {
  const { door } = SIZES[layout];
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 16;
  const chance = makeChance(layout === "wide" ? 26 : 12);
  const pieces: Parameters<typeof flats>[0] = [];
  const free = (x: number, y: number, r: number) =>
    pieces.every((other) => Math.hypot(other.x - x, (other.y - y) * 0.8) > r + Math.max(other.w, other.h * 0.62) / 2);
  const add = (x: number, y: number) => {
    const kind = Math.floor(chance() * DESIGNS.length);
    const { x: px, y: py, w, h } = places[kind];
    const [wide, high] = sizeOf(DESIGNS[kind].shape);
    if (x + wide * 0.62 > -door - 0.12 && x < 0) return;
    if (!free(x, y, Math.max(wide, high * 0.62) / 2 + 0.06)) return;
    const turn = (chance() - 0.5) * 0.42 * (chance() > 0.75 ? 1.7 : 0.7);
    pieces.push({ x, y, z: 0.006, w: wide, h: high, turn, on: [px / WIDE, 1 - (py + h) / HIGH, (px + w) / WIDE, 1 - py / HIGH] });
  };
  // Many beside the door, and fewer further away and lower down.
  for (let i = 0; i < 1100; i++) {
    const [u, v] = [chance() ** 1.5, chance()];
    const [x, y] = [-door - 0.5 - u * 13, 5.2 - v * 10.5];
    if (chance() > (1 - u * 0.75) * (0.35 + 0.65 * (1 - Math.abs(y - 0.8) / 7))) continue;
    add(x, y);
  }
  // On the other side only a few, clear of the name.
  if (layout === "wide") for (const [x, y] of [[door + 5.4, 3.1], [door + 6.3, 0.9], [door + 5.1, -2.6]]) add(x, y);
  const paper = new Mesh(flats(pieces), new MeshStandardMaterial({ map: picture, roughness: 0.42, envMapIntensity: 1 }));
  const shade = new Mesh(
    flats(pieces.map((piece) => ({ ...piece, x: piece.x + 0.03, y: piece.y - 0.05, z: 0.003, w: piece.w * 1.22, h: piece.h * 1.14, on: [0, 0, 1, 1] }))),
    new MeshBasicMaterial({ map: soft, color: "#1c0f04", transparent: true, opacity: 0.5, depthWrite: false })
  );
  return {
    objects: [shade, paper],
    material: paper.material,
    dispose: () => {
      for (const { geometry, material } of [paper, shade]) {
        geometry.dispose();
        material.dispose();
      }
      picture.dispose();
    },
  };
};

/** The visitor's own print: in the tray first, and then on the steel. */
export const makeOwn = (layout: LayoutName, soft: CanvasTexture) => {
  const { tray, front, deep } = SIZES[layout];
  const sheet = document.createElement("canvas");
  const picture = new CanvasTexture(sheet);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 16;
  const make = (shine: number) => {
    const paper = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ map: picture, roughness: 0.4, envMapIntensity: shine }));
    const shade = new Mesh(new PlaneGeometry(1.24, 1.16), new MeshBasicMaterial({ map: soft, color: "#1c0f04", transparent: true, opacity: 0.55, depthWrite: false }));
    return { paper, shade };
  };
  const [lying, stuck] = [make(0.4), make(1)];
  // In the tray it is lit by the ring, which is no lamp of this scene.
  lying.paper.material.emissiveMap = picture;
  lying.paper.material.emissive.set("#ffffff");
  lying.paper.material.emissiveIntensity = 0.62;
  let size = [1, 1];
  const floor = tray[1] - tray[3] / 2 + 0.1;
  return {
    objects: [lying.shade, lying.paper, stuck.shade, stuck.paper],
    sheet,
    material: stuck.paper.material,
    /** The paper of the tray, for finding it under a finger. */
    paper: lying.paper,
    renew: (shape: Shape) => {
      size = sizeOf(shape);
      picture.dispose();
      picture.needsUpdate = true;
    },
    /** `drop` is how far it has fallen, `tilt` how far it leans, `kept` how far it sticks. */
    place: (drop: number, tilt: number, kept: number) => {
      // A little larger than it is, or nobody could see who is on it.
      const [wide, high] = size.map((one) => one * 1.12);
      const lean = 0.2;
      const turn = -0.05 * tilt;
      const up = (1 - drop) * (high + 0.75);
      lying.paper.visible = lying.shade.visible = drop > 0 && kept === 0;
      lying.paper.scale.set(wide, high, 1);
      lying.shade.scale.set(wide, high, 1);
      const y = floor + (high / 2) * Math.cos(lean) + (wide / 2) * Math.abs(Math.sin(turn)) + up;
      const z = front - deep + 0.32 + (high / 2) * Math.sin(lean);
      lying.paper.position.set(0, y, z);
      lying.paper.rotation.set(-lean, 0, turn);
      lying.shade.position.set(0.06, y - 0.05, front - deep + 0.02);
      lying.shade.rotation.z = turn;
      lying.shade.material.opacity = 0.42 * drop;
      const [x, height, angle, large] = OWN[layout];
      stuck.paper.visible = stuck.shade.visible = kept > 0;
      const near = 1 + (1 - kept) * 0.5;
      stuck.paper.position.set(x, height, 0.012 + (1 - kept) * 1.2);
      stuck.paper.rotation.z = angle * (2 - kept);
      stuck.paper.scale.set(wide * large * near, high * large * near, 1);
      stuck.shade.position.set(x + 0.05 + (1 - kept) * 0.5, height - 0.08 - (1 - kept) * 0.7, 0.008);
      stuck.shade.rotation.z = angle * (2 - kept);
      stuck.shade.scale.set(wide * large, high * large, 1);
      stuck.shade.material.opacity = 0.6 * kept;
      stuck.paper.material.transparent = kept < 1;
      stuck.paper.material.opacity = Math.min(kept * 3, 1);
    },
    dispose: () => {
      for (const { paper, shade } of [lying, stuck]) for (const mesh of [paper, shade]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      picture.dispose();
    },
  };
};
