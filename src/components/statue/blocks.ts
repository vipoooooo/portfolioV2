import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  type Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { ProjectId } from "../../data/portfolio.data";
import { font } from "../../theme/tokens";
import { BLOCK_SIZE } from "./room";

interface BlockLook {
  /** The project it opens. */
  project?: ProjectId;
  background: string;
  /** Draws on a square of 100 by 100. */
  draw: (pen: CanvasRenderingContext2D) => void;
}

const PIXELS = 256;

const line = (pen: CanvasRenderingContext2D, path: string, colour: string, width: number) => {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.stroke(new Path2D(path));
};

/** In the order in which they are hidden in the head. */
export const LOOKS: BlockLook[] = [
  {
    project: "smartnas",
    background: "#101211",
    draw: (pen) => {
      const ring = (part: number, colour: string) => {
        pen.beginPath();
        pen.arc(50, 52, 29, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * part));
        pen.strokeStyle = colour;
        pen.lineWidth = 9;
        pen.stroke();
      };
      ring(1, "#2a3a30");
      ring(0.6, "#30d158");
      pen.fillStyle = "#ffffff";
      pen.font = `600 21px ${font.text}`;
      pen.fillText("GB", 50, 53);
    },
  },
  {
    project: "eccc-website",
    background: "#2f6fe4",
    draw: (pen) =>
      line(
        pen,
        "M50 21a29 29 0 1 0 0 58a29 29 0 1 0 0-58ZM50 21c-17 16-17 42 0 58M50 21c17 16 17 42 0 58M23 40h54M23 60h54",
        "#ffffff",
        5
      ),
  },
  {
    project: "filelog",
    background: "#7a4be0",
    draw: (pen) => {
      pen.fillStyle = "#ffffff";
      pen.fill(new Path2D("M34 20h22l15 15v40a5 5 0 0 1-5 5H34a5 5 0 0 1-5-5V25a5 5 0 0 1 5-5Z"));
      pen.fillStyle = "#c9b3ff";
      pen.fill(new Path2D("M56 20l15 15H60a4 4 0 0 1-4-4Z"));
      line(pen, "M39 48h22M39 58h22M39 68h13", "#7a4be0", 4.5);
    },
  },
  {
    background: "#fc6b6a",
    draw: (pen) => {
      line(pen, "M26 72h30M74 28H44", "#ffc2c1", 3);
      line(pen, "M26 72C58 72 42 28 74 28", "#ffffff", 6);
      pen.fillStyle = "#ffffff";
      for (const [x, y] of [[57, 72], [43, 28]]) {
        pen.beginPath();
        pen.arc(x, y, 6, 0, Math.PI * 2);
        pen.fill();
      }
    },
  },
  {
    background: "#ffd23f",
    draw: (pen) => {
      pen.fillStyle = "#3b2c00";
      pen.font = `500 50px ${font.display}`;
      pen.fillText("Aa", 50, 53);
    },
  },
];

const picture = ({ background, draw }: BlockLook) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PIXELS;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.scale(PIXELS / 100, PIXELS / 100);
    pen.fillStyle = background;
    pen.fillRect(0, 0, 100, 100);
    pen.lineCap = pen.lineJoin = "round";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    draw(pen);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

/** The small blocks, with the same picture on every side. */
export const makeBlocks = () => {
  const geometry = new RoundedBoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE, 4, 0.011);
  const meshes = LOOKS.map((look) => {
    const mesh = new Mesh(
      geometry,
      new MeshStandardMaterial({ map: picture(look), roughness: 0.45 })
    );
    mesh.visible = false;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
  return {
    meshes,
    place: (poses: { position: Vector3; turn: Quaternion }[]) =>
      meshes.forEach((mesh, i) => {
        mesh.visible = i < poses.length;
        if (!mesh.visible) return;
        mesh.position.copy(poses[i].position);
        mesh.quaternion.copy(poses[i].turn);
      }),
    dispose: () => {
      geometry.dispose();
      for (const { material } of meshes) {
        material.map?.dispose();
        material.dispose();
      }
    },
  };
};
