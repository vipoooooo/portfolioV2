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
import type { Sizes } from "./parts";
import { drawStrip, LEAN, makeStrip, STRIP, STRIP_PICTURE } from "./strip";

/** How far in the strip stands on the floor of the tray. */
const FOOT = -0.3;

/** The strip in the tray. `material` is the paper that it is printed on. */
export const makeTray = (
  renderer: Pick<WebGLRenderer, "localClippingEnabled">,
  material: MeshStandardMaterial,
  sizes: Sizes
) => {
  const { tray, mouth, deep } = sizes;
  // The strip, and the soft shade it leaves on the steel behind it.
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = STRIP_PICTURE;
  const photos = new CanvasTexture(sheet);
  photos.colorSpace = SRGBColorSpace;
  photos.anisotropy = 16;
  material.map = photos;
  // It comes through the top of the tray; what is higher is inside the wall.
  // The renderer only cuts it when it is told to look for that.
  renderer.localClippingEnabled = true;
  material.clippingPlanes = [new Plane(new Vector3(0, -1, 0), tray[1] + mouth[1] / 2)];
  material.clipShadows = true;
  const strip = new Mesh(makeStrip(FOOT, -deep + 0.1), material);
  const floor = tray[1] - mouth[1] / 2 - (sizes.slope * FOOT) / deep;
  const middle = tray[0] + 0.04;
  const shade = new Mesh(
    new PlaneGeometry(mouth[0] - 0.12, mouth[1] - 0.12),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        size: { value: new Vector2(STRIP.width / 2, STRIP.length / 2) },
        middle: { value: new Vector2() },
        turn: { value: LEAN },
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

  // And where its foot touches the floor.
  const dark = paint(128, 128, (pen) => {
    const spot = pen.createRadialGradient(64, 64, 4, 64, 64, 64);
    spot.addColorStop(0, "rgba(12,8,6,.85)");
    spot.addColorStop(0.45, "rgba(12,8,6,.38)");
    spot.addColorStop(1, "rgba(12,8,6,0)");
    pen.fillStyle = spot;
    pen.fillRect(0, 0, 128, 128);
  });
  const contact = new Mesh(
    new PlaneGeometry(STRIP.width * 1.35, 0.62),
    new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false })
  );
  contact.position.set(
    middle - (STRIP.length / 2) * Math.sin(-LEAN), floor + 0.012 + sizes.slope * 0.06, FOOT - 0.06
  );
  contact.rotation.x = -Math.PI / 2 + Math.atan(sizes.slope / deep);

  return {
    objects: [shade, contact, strip],
    strip,
    /** The strip as a flat picture, for keeping. */
    sheet,
    /** `drop` is how far it has come, `tilt` how far it leans; from 0 to 1. */
    place: (drop: number, tilt: number) => {
      const up = 1 - drop;
      const turn = LEAN * tilt;
      strip.visible = shade.visible = contact.visible = drop > 0;
      // Its lowest corner stands on the floor, however far it leans.
      strip.position.set(
        middle - 0.04 * up,
        floor + (STRIP.length / 2) * Math.cos(turn) + (STRIP.width / 2) * Math.abs(Math.sin(turn)) + up * (STRIP.length + 0.9),
        0
      );
      strip.rotation.z = turn;
      shade.material.uniforms.middle.value.set(strip.position.x - tray[0] + 0.05, strip.position.y - tray[1] - 0.09);
      shade.material.uniforms.turn.value = turn;
      contact.material.opacity = drop ** 6;
    },
    /** Fills the four frames of the strip. */
    print: (draw: Parameters<typeof drawStrip>[1]) => {
      const pen = sheet.getContext("2d");
      if (pen) drawStrip(pen, draw);
      photos.needsUpdate = true;
    },
    dispose: () => {
      for (const mesh of [shade, contact, strip]) mesh.geometry.dispose();
      shade.material.dispose();
      contact.material.dispose();
      dark.dispose();
      photos.dispose();
    },
  };
};
