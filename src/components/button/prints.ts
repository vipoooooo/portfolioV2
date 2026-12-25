import { Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from "three";
import { paint } from "../player/looks";
import { COLOURS, inkOn, KNOBS, MARKS, SOUNDS, TITLES, titleOf, type SoundName } from "./design";
import { pointsTo, WORDS_WIDE, type Panel } from "./panel";

/** Dots for every ten centimetres. */
const SHARP = 380;
const INK = "rgba(38,37,36,.92)";
const FAINT = "rgba(38,37,36,.5)";

const lay = (mesh: Mesh, x: number, height: number, y: number) => {
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, height, -y);
  return mesh;
};

/** Dark lettering and marks, as if screen-printed on the white plate. */
const makeMarkings = ({ size, well, slot, keys, key, knobs, knob, top }: Panel) => {
  const [wide, deep] = size;
  const picture = paint(wide * SHARP, deep * SHARP, (pen) => {
    const at = (x: number, y: number): [number, number] => [(x + wide / 2) * SHARP, (deep / 2 - y) * SHARP];
    pen.textBaseline = "middle";
    pen.lineCap = "round";
    pen.fillStyle = INK;

    // The maker's name.
    pen.textAlign = "left";
    pen.font = `500 ${0.2 * SHARP}px "Funnel Display", Inter, sans-serif`;
    // Above the button, or beside the paper where the screen lies there.
    if (wide > deep) pen.fillText("Viphou", ...at(well[0] - well[2] / 2 + 0.18, well[1] + well[3] / 2 + 0.17));
    else pen.fillText("Viphou", ...at(-wide / 2 + 0.42, slot[1]));

    pen.textAlign = "center";
    pen.font = `500 ${0.115 * SHARP}px Inter, sans-serif`;
    // Where the knobs stand in a row, there is no room for one more word.
    if (wide > deep)
      pen.fillText(TITLES.sound, ...at(keys[0][0], keys[0][1] - key[1] / 2 - 0.16));

    for (const name of KNOBS) {
      const [x, y] = knobs[name];
      pen.fillStyle = INK;
      pen.fillText(TITLES[name], ...at(x, y - knob[0] - 0.2));
      for (let i = 0; i < MARKS; i++) {
        const turn = pointsTo(i / (MARKS - 1));
        const out = (far: number) => at(x + Math.sin(turn) * far, y + Math.cos(turn) * far);
        if (name === "colour") {
          pen.fillStyle = COLOURS[i].hex;
          pen.beginPath();
          pen.arc(...out(0.363), 0.029 * SHARP, 0, 2 * Math.PI);
          pen.fill();
          continue;
        }
        const large = i % 5 === 0;
        pen.strokeStyle = large ? INK : FAINT;
        pen.lineWidth = 0.013 * SHARP;
        pen.beginPath();
        pen.moveTo(...out(0.33));
        pen.lineTo(...out(large ? 0.392 : 0.372));
        pen.stroke();
      }
    }
  });
  const mesh = new Mesh(
    new PlaneGeometry(wide, deep),
    // It takes light and shade like the plate it is printed on.
    new MeshStandardMaterial({
      map: picture, transparent: true, depthWrite: false, roughness: 0.6,
      polygonOffset: true, polygonOffsetFactor: -2,
    })
  );
  mesh.receiveShadow = true;
  return lay(mesh, 0, top + 0.0015, 0);
};

/** One word on a clear film. */
const makeWord = (word: string, [wide, deep]: number[], height: number, weight: number) => {
  const draw = (ink: string) =>
    paint(wide * 640, deep * 640, (pen) => {
      pen.fillStyle = ink;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.font = `${weight} ${height * 640}px Inter, sans-serif`;
      pen.fillText(word, (wide * 640) / 2, (deep * 640) / 2 + height * 20);
    });
  const mesh = new Mesh(
    new PlaneGeometry(wide, deep),
    new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, draw };
};

export const makePrints = (panel: Panel) => {
  const markings = makeMarkings(panel);
  const keys = Object.fromEntries(
    SOUNDS.map((sound) => {
      const { mesh, draw } = makeWord(titleOf(sound), panel.key, 0.125, 500);
      mesh.material.map = draw("#262524");
      return [sound, mesh];
    })
  ) as Record<SoundName, Mesh<PlaneGeometry, MeshBasicMaterial>>;
  // Drawn for letters that are one unit high, and made smaller from there.
  const words = makeWord("Press me", [WORDS_WIDE / 2 + 0.2, 0.75], 0.5, 600);
  const inks = new Map(["#ffffff", "#1b1b1d"].map((ink) => [ink, words.draw(ink)]));
  words.mesh.material.map = inks.get("#ffffff")!;
  return {
    markings,
    keys,
    words: words.mesh,
    /** Words in white, or dark on a light button. */
    inkFor: (colour: number) => {
      words.mesh.material.map = inks.get(inkOn(COLOURS[colour].hex))!;
    },
    dispose: () => {
      for (const picture of inks.values()) picture.dispose();
      for (const mesh of [markings, ...Object.values(keys), words.mesh]) {
        const { map } = mesh.material as MeshBasicMaterial;
        map?.dispose();
        mesh.geometry.dispose();
        (mesh.material as MeshBasicMaterial).dispose();
      }
    },
  };
};
