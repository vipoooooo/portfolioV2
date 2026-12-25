import {
  BackSide,
  BoxGeometry,
  DoubleSide,
  CanvasTexture,
  CylinderGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import type { Body } from "./body";
import { makeClamp, makeHollow, makeLip, makeRim, makeSheet, makeStrap, makeStud } from "./shapes";
import { CARD, STRAP, STUD, THICK } from "./sizes";

/** Dots of the picture for each dot of the card. */
export const SHARP = 2.6;
/** How much smaller than the plastic the paper is, in depth. */
const PAPER = THICK / 2 - 0.004;

/** A picture that is painted again and again. */
const makePrint = () => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(CARD.width * SHARP);
  canvas.height = Math.round(CARD.height * SHARP);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  const pen = canvas.getContext("2d");
  return {
    texture,
    paint: (draw: (pen: CanvasRenderingContext2D) => void) => {
      if (!pen) return;
      pen.setTransform(SHARP, 0, 0, SHARP, 0, 0);
      draw(pen);
      texture.needsUpdate = true;
    },
  };
};

const UP = new Vector3(0, 1, 0);

/** The card with its strap, its stud and the cord. */
export const makeModel = () => {
  const [front, back] = [makePrint(), makePrint()];
  // Under a glossy sheet of plastic, so it shines without being metal.
  // The sheets are thin, so either side of them has to throw the shadow.
  const printed = { roughness: 0.9, specularIntensity: 0.15, clearcoat: 0.42, clearcoatRoughness: 0.1, shadowSide: DoubleSide, toneMapped: false };
  const clear = {
    color: "#eef4f2", transparent: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false,
  };
  const looks = {
    front: new MeshPhysicalMaterial({ map: front.texture, ...printed }),
    back: new MeshPhysicalMaterial({ map: back.texture, ...printed }),
    rim: new MeshPhysicalMaterial({ ...clear, opacity: 0.62 }),
    lip: new MeshPhysicalMaterial({ ...clear, opacity: 0.4 }),
    strap: new MeshPhysicalMaterial({ ...clear, color: "#dfe7e3", opacity: 0.3, roughness: 0.16 }),
    // Seen through the front of the strap.
    inside: new MeshPhysicalMaterial({ ...clear, color: "#cfd9d4", opacity: 0.22, side: BackSide }),
    // Clear plastic is only bright and dark at its edges.
    edge: new MeshPhysicalMaterial({ ...clear, color: "#f8fbfa", opacity: 0.6 }),
    steel: new MeshStandardMaterial({ color: "#e3e2df", metalness: 1, roughness: 0.13 }),
    dull: new MeshStandardMaterial({ color: "#8e8d8a", metalness: 1, roughness: 0.42 }),
    cord: new MeshStandardMaterial({ color: "#3b3e2b", roughness: 0.85 }),
  } satisfies Record<string, Material>;

  const shapes: BufferGeometry[] = [];
  const add = (group: Group, shape: BufferGeometry, look: Material, { shadow = true, order = 0 } = {}) => {
    const mesh = new Mesh(shape, look);
    mesh.castShadow = shadow;
    mesh.receiveShadow = !look.transparent;
    mesh.renderOrder = order;
    group.add(mesh);
    shapes.push(shape);
    return mesh;
  };

  const card = new Group();
  add(card, makeSheet(), looks.front).position.z = PAPER;
  const behind = add(card, makeSheet(), looks.back, { shadow: false });
  behind.position.z = -PAPER;
  behind.rotation.y = Math.PI;
  add(card, makeRim(), looks.rim, { order: 1 });
  add(card, makeLip(), looks.lip, { shadow: false, order: 2 });

  const strap = new Group();
  const half = STRAP.length / 2;
  const band = makeStrap();
  add(strap, band, looks.inside, { shadow: false, order: 3 });
  add(strap, band, looks.strap, { shadow: false, order: 4 });
  const side = new BoxGeometry(0.035, STRAP.length - 0.32, STRAP.thick * 2.2);
  for (const x of [-1, 1]) add(strap, side, looks.edge, { shadow: false, order: 5 }).position.set(x * (STRAP.width / 2 - 0.03), 0.1, 0.02);
  const [stud, hollow] = [makeStud(), makeHollow()];
  for (const side of [0, 1]) {
    const cap = new Group();
    cap.position.set(0, STUD.up - half, side ? -STRAP.thick : STRAP.thick);
    cap.rotation.y = side * Math.PI;
    add(cap, stud, looks.steel);
    add(cap, hollow, looks.steel, { shadow: false });
    strap.add(cap);
  }
  add(strap, makeClamp(), looks.steel).position.y = half - 0.02;
  add(strap, new TorusGeometry(0.15, 0.032, 12, 40), looks.dull).position.y = half + 0.2;

  const line = new Group();
  const cord = add(line, new CylinderGeometry(0.034, 0.034, 1, 12, 1, true), looks.cord);
  const knot = add(line, new CylinderGeometry(0.066, 0.05, 0.22, 16), looks.dull);

  const [eye, along, turn] = [new Vector3(), new Vector3(), new Quaternion()];
  return {
    parts: [card, strap, new Group().add(line)],
    card, front, back,
    /** Puts everything where the physics says it is. */
    place: (body: Pick<Body, "card" | "strap" | "reel">) => {
      card.position.copy(body.card.at);
      card.quaternion.copy(body.card.turn);
      strap.position.copy(body.strap.at);
      strap.quaternion.copy(body.strap.turn);
      eye.set(0, half + 0.33, 0).applyQuaternion(body.strap.turn).add(body.strap.at);
      along.copy(body.reel).sub(eye);
      // While it falls in from above the reel, the cord is still loose.
      line.visible = along.y > 0;
      const long = along.length();
      turn.setFromUnitVectors(UP, along.divideScalar(long));
      cord.quaternion.copy(turn);
      knot.quaternion.copy(turn);
      // It goes on out of the picture, also when the card is pulled far down.
      cord.scale.y = long + 20;
      cord.position.copy(eye).addScaledVector(along, (long + 20) / 2);
      knot.position.copy(eye).addScaledVector(along, 0.08);
    },
    /** How much steel shows of the room. In the dark it would be a black hole. */
    gleam: (much: number) => {
      looks.steel.envMapIntensity = much;
    },
    dispose: () => {
      front.texture.dispose();
      back.texture.dispose();
      for (const look of Object.values(looks)) look.dispose();
      for (const shape of shapes) shape.dispose();
    },
  };
};
export type Model = ReturnType<typeof makeModel>;
