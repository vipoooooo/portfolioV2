import {
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  Color,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  type Texture,
} from "three";
import type { RecordInfo } from "../../data/records.data";
import deck from "./deck.json";
import { makeGroove, paint } from "./looks";
import { SLEEVE, THICK } from "./shelf";
import { VEIL } from "./veil";

export const LABEL = 0.5;

const EDGE = deck.record;
/** How far forward a sleeve comes that is held up, in the smallest steps of depth. */
const FORWARD = -4e6;
/** The light in which something is held up in a dark room. */
const GLOW = new Color("#fff8f0").multiplyScalar(1.05);

/** Seen from the side: flat label, smooth run-out, grooves, raised rim. */
const PROFILE = [
  [0, 0], [EDGE - 0.012, 0], [EDGE, 0.007], [EDGE, 0.015], [EDGE - 0.008, THICK + 0.002],
  [EDGE - 0.03, THICK + 0.002], [1.466, THICK - 0.002], [0.6, THICK - 0.002],
  [0.53, THICK - 0.001], [0.515, THICK], [0, THICK],
].map(([x, y]) => new Vector2(x, y));

/** Shared by all records. The grooves run around it, which bends the light. */
export const makeDiscShape = () => {
  const shape = new LatheGeometry(PROFILE, 160);
  const { position, uv } = shape.attributes;
  const along = new Float32Array(position.count * 4);
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const far = Math.hypot(x, z) || 1;
    along.set([z / far, 0, -x / far, 1], i * 4);
    // Across the picture of the groove runs the way from the middle out.
    uv.setXY(i, far === 1 && !x && !z ? 0 : far / EDGE, uv.getX(i));
  }
  shape.setAttribute("tangent", new BufferAttribute(along, 4));
  return shape;
};

const fitText = (pen: CanvasRenderingContext2D, text: string, size: number, wide: number, weight = 600) => {
  pen.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
  const long = pen.measureText(text).width;
  if (long > wide) pen.font = `${weight} ${(size * wide) / long}px Inter, system-ui, sans-serif`;
};

/** A plain sleeve, for a record without a picture. */
const drawCover = ({ paper, ink, title, artist }: RecordInfo, index: number) =>
  paint(1024, 1024, (pen) => {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, 1024, 1024);
    pen.fillStyle = ink;
    pen.textBaseline = "alphabetic";
    fitText(pen, String(index + 1), 760, 900);
    pen.fillText(String(index + 1), 56, 900);
    fitText(pen, title, 58, 640);
    pen.fillText(title, 64, 116);
    pen.globalAlpha = 0.75;
    fitText(pen, artist, 42, 640, 400);
    pen.fillText(artist, 64, 172);
    pen.globalAlpha = 1;
  });

const drawLabel = ({ paper, ink, title, artist }: RecordInfo) =>
  paint(512, 512, (pen) => {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, 512, 512);
    pen.strokeStyle = ink;
    pen.globalAlpha = 0.35;
    pen.lineWidth = 2;
    for (const r of [236, 92]) {
      pen.beginPath();
      pen.arc(256, 256, r, 0, 2 * Math.PI);
      pen.stroke();
    }
    pen.globalAlpha = 1;
    pen.fillStyle = ink;
    pen.textAlign = "center";
    fitText(pen, title, 38, 330);
    pen.fillText(title, 256, 128);
    fitText(pen, artist, 26, 300, 400);
    pen.fillText(artist, 256, 400);
    pen.font = "500 20px Inter, system-ui, sans-serif";
    pen.fillText("Side A", 100, 262);
    pen.fillText("33 ⅓", 412, 262);
  });

export interface Look {
  disc: Group;
  sleeve: Mesh<BoxGeometry, MeshStandardMaterial[]>;
  /** Draws it after the veil, so that it stays bright. */
  lift: (thing: "sleeve" | "disc", bright: boolean) => void;
  /**
   * `way` goes from 0, glossy in the daylight, to 1, held up to be looked at. The
   * darker the room, the more it then shines by itself.
   */
  face: (way: number, dark: number) => void;
  /** Lets the label shine as well, while the record is carried through the dark. */
  carry: (bright: number) => void;
  /** Brings the large cover, if there is only a small one so far. */
  sharpen: () => void;
  dispose: () => void;
}

/** In the crate of a phone a cover is hardly wider than a thumb. */
const smaller = (cover: string) => cover.replace("/600x600bb.", "/300x300bb.");

/** A record and its sleeve. */
export const makeRecord = (
  info: RecordInfo,
  index: number,
  shapes: { disc: LatheGeometry; label: CircleGeometry; sleeve: BoxGeometry },
  onPicture: () => void,
  small = false
): Look => {
  const groove = makeGroove(31 + index, [0.48, 0.61, 0.72, 0.86]);
  const vinyl = new MeshPhysicalMaterial({
    color: info.vinyl ?? "#121213",
    ...groove, roughness: 0.66, metalness: 0,
    anisotropy: 0.92, anisotropyRotation: Math.PI / 2,
    specularIntensity: 1, ior: 1.58,
  });
  const cover: Texture = drawCover(info, index);
  const label: Texture = drawLabel(info);
  const labelPaper = new MeshStandardMaterial({ map: label, emissiveMap: label, roughness: 0.62 });
  const front = new MeshPhysicalMaterial({ map: cover, emissiveMap: cover, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  const side = new MeshStandardMaterial({ color: new Color(info.paper).multiplyScalar(0.8), roughness: 0.7 });
  const pictures: Texture[] = [groove.map, groove.roughnessMap, cover, label];
  /** The best one that was asked for. A small one that comes late is not used. */
  let asked = "";
  const bring = (address: string) => {
    if (asked === address) return;
    asked = address;
    new TextureLoader().setCrossOrigin("anonymous").load(address, (picture) => {
      if (asked !== address) return picture.dispose();
      picture.colorSpace = SRGBColorSpace;
      picture.anisotropy = 8;
      pictures.push(picture);
      front.map = front.emissiveMap = labelPaper.map = labelPaper.emissiveMap = picture;
      onPicture();
    });
  };
  const large = info.cover;
  if (large) bring(small ? smaller(large) : large);

  const disc = new Group();
  const plate = new Mesh(shapes.disc, vinyl);
  const middle = new Mesh(shapes.label, labelPaper);
  middle.rotation.x = -Math.PI / 2;
  middle.position.y = THICK + 0.0012;
  for (const mesh of [plate, middle]) mesh.receiveShadow = true;
  plate.castShadow = true;
  disc.add(plate, middle);

  const sleeve = new Mesh(shapes.sleeve, [side, side, side, side, front, side]);
  sleeve.castShadow = sleeve.receiveShadow = true;
  return {
    disc,
    sleeve,
    lift: (thing, bright) => {
      // Whatever is see-through is drawn last; these only claim to be.
      const [meshes, materials] = thing === "sleeve" ? [[sleeve], [front, side]] : [[plate, middle], [vinyl, labelPaper]];
      for (const mesh of meshes) mesh.renderOrder = bright ? VEIL + 1 : 0;
      for (const material of materials) material.transparent = bright;
    },
    // Seen straight on, the gloss would lie over the picture like a haze.
    face: (way, dark) => {
      const matt = Math.max(way, 0.8 * dark);
      front.clearcoat = 0.25 - 0.23 * matt;
      front.specularIntensity = 1 - 0.88 * matt;
      // The crate and the player are nearer to us than its lower edge, but would
      // cut into the picture. By half way it is out of the crate.
      for (const material of [front, side]) {
        material.polygonOffset = way > 0.5;
        material.polygonOffsetUnits = FORWARD * Math.max(2 * way - 1, 0);
      }
      front.emissive.copy(GLOW).multiplyScalar(way * dark);
      // The lamps over the table only reach a part of it.
      front.color.setScalar(1 - 0.9 * way * dark);
      // Under a lamp the shine in the grooves stays closer together.
      vinyl.roughness = 0.66 - 0.24 * dark;
    },
    carry: (bright) => {
      labelPaper.emissive.copy(GLOW).multiplyScalar(bright);
    },
    sharpen: () => {
      if (large) bring(large);
    },
    dispose: () => {
      asked = "";
      for (const picture of pictures) picture.dispose();
      for (const material of [vinyl, labelPaper, front, side]) material.dispose();
    },
  };
};

export const makeShapes = () => {
  const sleeve = new BoxGeometry(SLEEVE.size, SLEEVE.size, SLEEVE.thick);
  // It stands on its lower edge.
  sleeve.translate(0, SLEEVE.size / 2, 0);
  const label = new CircleGeometry(LABEL, 72);
  return {
    disc: makeDiscShape(),
    label,
    sleeve,
  };
};
