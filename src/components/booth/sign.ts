import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import type { Kit } from "./solid";

const SHARP = 380;

/** Dark glass with letters that glow in it: this is how the machine speaks. */
export const makeSign = (kit: Kit, [x, y, wide, high]: number[], face: number) => {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [Math.round(wide * SHARP), Math.round(high * SHARP)];
  const picture = kit.keep(new CanvasTexture(sheet));
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 16;
  const lit = kit.keep(new MeshBasicMaterial({ map: picture, toneMapped: false }));

  let said: string | null = null;
  const say = (text: string) => {
    const pen = sheet.getContext("2d");
    if (text === said || !pen) return;
    said = text;
    const { width: W, height: H } = sheet;
    pen.shadowBlur = 0;
    pen.fillStyle = "#0c0705";
    pen.fillRect(0, 0, W, H);
    const warm = pen.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    warm.addColorStop(0, "rgba(255,110,25,.13)");
    warm.addColorStop(1, "rgba(255,110,25,0)");
    pen.fillStyle = warm;
    pen.fillRect(0, 0, W, H);

    pen.textAlign = "center";
    pen.textBaseline = "middle";
    const setSize = (size: number) => (pen.font = `500 ${size}px "Funnel Display", Inter, sans-serif`);
    setSize(H * 0.5);
    // A long line gets smaller, so that all of it can be read.
    setSize(H * 0.5 * Math.min((W * 0.92) / Math.max(pen.measureText(text).width, 1), 1));
    pen.fillStyle = "#ffb066";
    pen.shadowColor = "rgba(255,110,20,.95)";
    for (const blur of [0.22, 0.06]) {
      pen.shadowBlur = H * blur;
      pen.fillText(text, W / 2, H * 0.53);
    }
    pen.shadowBlur = 0;
    const shine = pen.createLinearGradient(0, 0, 0, H);
    for (const [at, strong] of [[0, 0.09], [0.42, 0.02], [0.43, 0]]) shine.addColorStop(at, `rgba(255,255,255,${strong})`);
    pen.fillStyle = shine;
    pen.fillRect(0, 0, W, H);
    picture.needsUpdate = true;
  };
  say("");

  return {
    objects: [
      kit.put(new PlaneGeometry(wide, high), lit, x, y, face + 0.002),
      kit.put(kit.window(wide, high, 0.05), kit.rim, x, y, face, true),
    ],
    say,
  };
};
