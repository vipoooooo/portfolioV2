import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
} from "three";
import { BALL } from "./room";

const paint = (width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (pen) draw(pen);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

/** Deep green resin with lighter veins, and three holes for the fingers. */
const resin = () =>
  paint(1024, 512, (pen) => {
    pen.fillStyle = "#0d3b2e";
    pen.fillRect(0, 0, 1024, 512);
    pen.filter = "blur(5px)";
    for (let i = 0; i < 46; i++) {
      const y = (i * 137) % 512;
      const x = (i * 389) % 1024;
      pen.strokeStyle = i % 3 ? "rgba(46,140,104,.5)" : "rgba(160,214,184,.34)";
      pen.lineWidth = 3 + (i % 5) * 4;
      pen.beginPath();
      pen.moveTo(x - 160, y);
      pen.bezierCurveTo(x - 60, y - 90, x + 50, y + 100, x + 170, y - 20);
      pen.stroke();
    }
    pen.filter = "none";
    for (const [x, y, wide] of [[238, 214, 15], [282, 214, 15], [260, 266, 18]]) {
      pen.fillStyle = "#04120d";
      pen.beginPath();
      pen.ellipse(x, y, wide, wide, 0, 0, 2 * Math.PI);
      pen.fill();
    }
  });

/** A white feather, 256 by 512, its tip at the top. */
const plume = () =>
  paint(256, 512, (pen) => {
    pen.lineCap = "round";
    /** The quill bends a little to the right. */
    const spine = (part: number) => 112 + 34 * part * part;
    const count = 230;
    for (let i = 0; i <= count; i++) {
      const part = i / count;
      const y = 410 - part * 350;
      // Broad below, and drawn out to a soft tip.
      const full = Math.min(part / 0.16, 1) ** 0.7 * (1 - part ** 2.6) ** 0.8;
      for (const side of [-1, 1]) {
        const wide = (side < 0 ? 58 : 44) * full;
        // Here and there the barbs part, as they do on a real one.
        const split = Math.sin(i * 0.31 + side) > 0.93 || Math.sin(i * 0.083 + side * 2) > 0.985;
        if (split) continue;
        const loose = 1 - 0.1 * Math.abs(Math.sin(i * 1.7));
        pen.strokeStyle = i % 5 ? "#ffffff" : "#e6e0d4";
        pen.lineWidth = 2.6;
        pen.beginPath();
        pen.moveTo(spine(part), y);
        pen.quadraticCurveTo(
          spine(part) + side * wide * 0.7, y - 14,
          spine(part) + side * wide * loose, y - 46
        );
        pen.stroke();
      }
    }
    // Down at the bottom.
    pen.lineWidth = 1.6;
    pen.strokeStyle = "#ffffff";
    for (let i = 0; i < 40; i++) {
      const y = 440 - i * 1.6;
      const side = i % 2 ? 1 : -1;
      pen.beginPath();
      pen.moveTo(112, y);
      pen.quadraticCurveTo(112 + side * 22, y + 8, 112 + side * (26 + (i * 13) % 22), y - 12 + (i * 7) % 20);
      pen.stroke();
    }
    pen.strokeStyle = "#d9ccb2";
    pen.lineWidth = 6;
    pen.beginPath();
    pen.moveTo(110, 508);
    pen.quadraticCurveTo(112, 260, 144, 50);
    pen.stroke();
  });

export const makeProps = (reflections: Texture) => {
  const ball = new Mesh(
    new SphereGeometry(BALL.radius, 48, 32),
    new MeshPhysicalMaterial({
      map: resin(), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08,
      envMap: reflections, envMapIntensity: 0.6,
    })
  );
  const long = 0.24;
  const down = plume();
  const shape = new PlaneGeometry(long / 2, long, 6, 16);
  // It curls, and is held by the quill, which sits above the spot.
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i) + long / 2;
    position.setXYZ(i, x, long - y, 0.05 * ((long - y) / long) ** 2 + 6 * x * x);
  }
  shape.computeVertexNormals();
  const feather = new Mesh(
    shape,
    new MeshStandardMaterial({
      map: down, alphaTest: 0.35, side: DoubleSide, roughness: 0.9,
      // Light shines through it.
      emissive: "#ffffff", emissiveMap: down, emissiveIntensity: 0.5,
      // It bends around whatever it strokes, and never sinks into it.
      transparent: true, depthTest: false,
    })
  );
  feather.renderOrder = 3;
  for (const mesh of [ball, feather]) {
    mesh.castShadow = true;
    mesh.visible = false;
  }
  return {
    ball,
    feather,
    /** Less light shines through the feather in a dark room. */
    light: (dark: number) => void (feather.material.emissiveIntensity = 0.5 - 0.42 * dark),
    dispose: () => {
      for (const { geometry, material } of [ball, feather]) {
        geometry.dispose();
        material.map?.dispose();
        material.dispose();
      }
    },
  };
};
