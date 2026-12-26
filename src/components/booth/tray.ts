import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  Plane,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type MeshStandardMaterial,
  type WebGLRenderer,
} from "three";
import { paint } from "../player/looks";
import { VEIL } from "../player/veil";
import { between, straighten, type Lifted } from "./lineup";
import type { Sizes } from "./parts";
import { HOLDS, type Paper } from "./stack";
import { HELD, type Carry } from "./carry";
import { BOW, drawStrip, makeStrip, STRIP, STRIP_PICTURE } from "./strip";

/** How far in the front strip stands on the floor of the tray, and how much further the next ones. */
const FOOT = -0.3;
const BEHIND = 0.036;

/** The strips in the tray. `material` is the paper that they are printed on. */
export const makeTray = (
  renderer: Pick<WebGLRenderer, "localClippingEnabled">,
  material: MeshStandardMaterial,
  sizes: Sizes
) => {
  const { tray, mouth, deep } = sizes;
  // It comes through the top of the tray; what is higher is inside the wall.
  // The renderer only cuts it when it is told to look for that.
  renderer.localClippingEnabled = true;
  const top = tray[1] + mouth[1] / 2;
  const plane = new Plane(new Vector3(0, -1, 0), top);
  material.clippingPlanes = [plane];
  material.clipShadows = true;
  const cut = material.clippingPlanes;
  const head = -deep + 0.18;
  const shape = makeStrip(FOOT, head);
  /** They lean back, and slide up and down along that slope, or they would cut through each other. */
  const slope = (head - FOOT) / STRIP.length;
  const floor = tray[1] - mouth[1] / 2 - (sizes.slope * FOOT) / deep;

  // The shade that a strip leaves on the strips behind it.
  const [wide, long] = [128, Math.round(128 * STRIP.length)];
  const blur = paint(wide * 1.25, long * 1.05, (pen) => {
    // Safari knows no blur for a picture, but it knows shadows.
    pen.shadowBlur = 15;
    pen.shadowColor = pen.fillStyle = "rgba(8,5,4,.85)";
    pen.fillRect(wide * 0.125, long * 0.025, wide, long);
  });
  const larger = makeStrip(FOOT, head, [1.25, 1.05]);
  const soft = new MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false, clippingPlanes: cut });

  // The light around the one that is pointed at. Those in front of it hide their part of that.
  const edge = makeStrip(FOOT, head, [1.09, 1.017]);
  const white = new MeshBasicMaterial({ color: "#fff4e2", transparent: true, depthWrite: false, toneMapped: false, clippingPlanes: cut });

  // And the soft shade on the steel, where the foot touches the floor.
  const dark = paint(128, 128, (pen) => {
    const spot = pen.createRadialGradient(64, 64, 4, 64, 64, 64);
    spot.addColorStop(0, "rgba(12,8,6,.85)");
    spot.addColorStop(0.45, "rgba(12,8,6,.38)");
    spot.addColorStop(1, "rgba(12,8,6,0)");
    pen.fillStyle = spot;
    pen.fillRect(0, 0, 128, 128);
  });

  const makePaper = () => {
    const sheet = document.createElement("canvas");
    [sheet.width, sheet.height] = STRIP_PICTURE;
    const photos = new CanvasTexture(sheet);
    photos.colorSpace = SRGBColorSpace;
    photos.anisotropy = 16;
    const printed = material.clone();
    printed.map = photos;
    printed.clippingPlanes = cut;
    // Held up in the dark, it shines by itself.
    printed.emissiveMap = photos;
    const shade = new Mesh(
      new PlaneGeometry(mouth[0] - 0.12, mouth[1] - 0.12),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          size: { value: new Vector2(STRIP.width / 2, STRIP.length / 2) },
          middle: { value: new Vector2() },
          turn: { value: 0 },
          strong: { value: 1 },
        },
        vertexShader: `
          varying vec2 at;
          void main() {
            at = position.xy;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec2 size, middle;
          uniform float turn, strong;
          varying vec2 at;
          void main() {
            vec2 on = at - middle;
            on = vec2(cos(turn) * on.x + sin(turn) * on.y, cos(turn) * on.y - sin(turn) * on.x);
            vec2 far = abs(on) - size;
            float away = length(max(far, 0.0)) + min(max(far.x, far.y), 0.0);
            // It stands off the wall at its foot, so the shade is softer there.
            float up = clamp(on.y / size.y * 0.5 + 0.5, 0.0, 1.0);
            float soft = mix(0.42, 0.13, up);
            gl_FragColor = vec4(0.03, 0.02, 0.015, strong * mix(0.4, 0.62, up) * (1.0 - smoothstep(-soft * 0.4, soft, away)));
          }`,
      })
    );
    shade.position.set(tray[0], tray[1], -deep + 0.004);

    const contact = new Mesh(
      new PlaneGeometry(STRIP.width * 1.35, 0.62),
      new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false })
    );
    contact.rotation.x = -Math.PI / 2 + Math.atan(sizes.slope / deep);
    const strip = new Mesh(shape, printed);
    const under = new Mesh(larger, soft.clone());
    under.material.clippingPlanes = cut;
    under.position.z = -0.016;
    const light = new Mesh(edge, white.clone());
    light.material.clippingPlanes = cut;
    light.position.z = -0.008;
    light.renderOrder = 1;
    strip.add(under, light);
    return { strip, under, light, shade, contact, sheet, photos };
  };
  const papers = Array.from({ length: HOLDS }, makePaper);
  const [ink, gloss] = [material.color.clone(), "clearcoat" in material ? Number(material.clearcoat) : 0];
  /** Facing us, it no longer leans back, and its middle is where the row wants it. */
  const upright = Math.atan(-slope);
  const middle = new Vector3(0, 0, (FOOT + head) / 2).applyAxisAngle(new Vector3(1, 0, 0), upright);

  return {
    objects: papers.flatMap(({ strip, shade, contact }) => [shade, contact, strip]),
    strips: papers.map(({ strip }) => strip),
    /** `lifted` says which of them are held up, and where to; see `Lineup`. */
    place: (all: Paper[], lifted: ((Lifted & { row: Vector3 }) | null)[] = [], carry?: Pick<Carry, "slot" | "x" | "y" | "lean" | "way" | "glow">) => {
      // Those that are held up may be higher than the tray.
      plane.constant = lifted.some(Boolean) || carry?.slot != null ? 1000 : top;
      papers.forEach(({ strip, under, light, shade, contact }, i) => {
        const { drop, x, lean, depth } = all[i];
        const up = (1 - drop) * (STRIP.length + 0.9);
        strip.visible = shade.visible = contact.visible = drop > 0;
        // Its lowest corner stands on the floor, however far it leans.
        strip.position.set(
          tray[0] + x,
          floor + (STRIP.length / 2) * Math.cos(lean) + (STRIP.width / 2) * Math.abs(Math.sin(lean)) + up,
          // Bent as they are, they need a little more room while one moves past another.
          slope * up - BEHIND * depth + (depth ? -1 : 1) * BOW * Math.min(up, 1)
        );
        const held = lifted[i];
        /** Out of the tray, in someone's hand. */
        const out = carry?.slot === i ? carry : null;
        const glow = carry?.glow[i] ?? 0;
        const way = held ? straighten(held.way) : (out?.way ?? 0);
        const here = 1 - way;
        // The last one has nothing but steel behind it.
        under.visible = depth < all.filter((one) => one.drop > 0).length - 1 && (way < 0.25 || out !== null);
        if (out) under.visible = true;
        under.material.opacity = out ? 1 - 0.45 * way : 1 - 4 * way;
        light.visible = glow > 0;
        light.material.opacity = 0.95 * glow;
        shade.material.uniforms.middle.value.set(strip.position.x - tray[0] + 0.05, strip.position.y - tray[1] - 0.09);
        shade.material.uniforms.turn.value = lean;
        shade.material.uniforms.strong.value = (1 - 0.3 * depth) * here;
        contact.position.set(strip.position.x + (STRIP.length / 2) * Math.sin(lean), floor + 0.012 + sizes.slope * 0.06, FOOT - 0.06);
        contact.material.opacity = drop ** 6 * here;

        if (held) strip.position.copy(between(strip.position, held.row.clone().sub(middle), held.way));
        if (out) {
          // Towards us first, so that it does not cut through the steel.
          const z = 1 - (1 - way) ** 3;
          strip.position.set(
            strip.position.x + (out.x - strip.position.x) * way,
            strip.position.y + (out.y - middle.y - strip.position.y) * way,
            strip.position.z + (HELD - middle.z - strip.position.z) * z
          );
        }
        strip.rotation.set(upright * way, 0, lean * here + (out ? out.lean * way : 0));
        // Whatever is see-through is drawn last, after the darkness; this only claims to be.
        strip.renderOrder = held ? VEIL + 1 : 0;
        const { material } = strip;
        material.transparent = Boolean(held);
        // What is held up in the dark shines by itself. In a hand it only has the light of the room.
        material.color.copy(ink).multiplyScalar(1 - (held ? 0.97 * way : 0));
        material.emissive.setScalar(held ? way * held.bright : 0.16 * glow);
        if ("clearcoat" in material) material.clearcoat = Math.max(gloss * here, 0.02);
      });
    },
    /** Fills the four frames of one strip. */
    print: (slot: number, draw: Parameters<typeof drawStrip>[1]) => {
      const { sheet, photos } = papers[slot];
      const pen = sheet.getContext("2d");
      if (pen) drawStrip(pen, draw);
      photos.needsUpdate = true;
    },
    dispose: () => {
      for (const { strip, under, light, shade, contact, photos } of papers) {
        for (const mesh of [shade, contact]) mesh.geometry.dispose();
        for (const one of [shade.material, contact.material, strip.material, under.material, light.material, photos]) one.dispose();
      }
      for (const one of [shape, larger, edge, soft, white, blur, dark]) one.dispose();
    },
  };
};
