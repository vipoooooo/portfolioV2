import { Color, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, ShaderMaterial } from "three";
import deck from "./deck.json";
import { paint } from "./looks";

const [WIDE, DEEP] = deck.size;
/** Dots for every ten centimetres. */
const SHARP = 460;
const INK = "rgba(240,236,228,.82)";
const FAINT = "rgba(240,236,228,.42)";
const PRINTED = new Color("#d9d6cf");

/** White lettering and marks, as if screen-printed on the top plate. */
const makeMarkings = () => {
  const picture = paint(WIDE * SHARP, DEEP * SHARP, (pen) => {
    const at = ([x, y]: number[]): [number, number] => [(x + WIDE / 2) * SHARP, (DEEP / 2 - y) * SHARP];
    pen.lineCap = "round";
    pen.textAlign = "center";
    pen.textBaseline = "middle";

    // The maker's name.
    pen.fillStyle = INK;
    pen.textAlign = "left";
    pen.font = `500 ${0.21 * SHARP}px "Funnel Display", Inter, sans-serif`;
    pen.fillText("Viphou", ...at([-2.05, 1.56]));
    pen.textAlign = "center";

    // Two speeds around the knob.
    const [sx, sy] = deck.speed;
    pen.font = `600 ${0.082 * SHARP}px Inter, sans-serif`;
    for (const [text, turn] of [["33", 0.62], ["45", -0.62]] as const) {
      const out = (far: number) => at([sx - Math.sin(turn) * far, sy + Math.cos(turn) * far]);
      pen.strokeStyle = INK;
      pen.lineWidth = 0.012 * SHARP;
      pen.beginPath();
      pen.moveTo(...out(0.21));
      pen.lineTo(...out(0.235));
      pen.stroke();
      pen.fillText(text, ...out(0.31));
    }

    // A scale beside the volume.
    const [fx, fy, long] = deck.fader;
    for (let i = 0; i <= 10; i++) {
      const y = fy - long / 2 + (long * i) / 10;
      const wide = i % 5 ? 0.035 : 0.06;
      for (const side of [-1, 1]) {
        pen.strokeStyle = i % 5 ? FAINT : INK;
        pen.lineWidth = 0.009 * SHARP;
        pen.beginPath();
        pen.moveTo(...at([fx + side * 0.055, y]));
        pen.lineTo(...at([fx + side * (0.055 + wide), y]));
        pen.stroke();
      }
    }
    pen.fillStyle = INK;
    pen.font = `500 ${0.066 * SHARP}px Inter, sans-serif`;
    pen.fillText("Volume", ...at([fx, fy + long / 2 + 0.15]));
  });
  const mesh = new Mesh(
    new PlaneGeometry(WIDE, DEEP),
    new MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: PRINTED })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = deck.top + 0.0015;
  return mesh;
};

type Sign = (pen: CanvasRenderingContext2D) => void;
const play: Sign = (pen) => {
  pen.moveTo(100, 82);
  pen.lineTo(178, 128);
  pen.lineTo(100, 174);
  pen.closePath();
};
const pause: Sign = (pen) => {
  pen.roundRect(88, 82, 28, 92, 8);
  pen.roundRect(140, 82, 28, 92, 8);
};
/** Two triangles against a bar. `way` is 1 for the next record, -1 for the one before. */
const skip = (way: number): Sign => (pen) => {
  const x = (far: number) => 128 + way * far;
  for (const start of [-56, -5]) {
    pen.moveTo(x(start), 90);
    pen.lineTo(x(start + 51), 128);
    pen.lineTo(x(start), 166);
    pen.closePath();
  }
  pen.roundRect(Math.min(x(47), x(60)), 90, 13, 76, 5);
};

/** A sign that lights up on a key. Of several, one shows at a time. */
const makeSign = ([x, y]: number[], size: number, ...signs: Sign[]) => {
  const pictures = signs.map((sign) =>
    paint(256, 256, (pen) => {
      pen.fillStyle = "#ffffff";
      pen.shadowColor = "rgba(255,255,255,.65)";
      pen.shadowBlur = 22;
      pen.beginPath();
      sign(pen);
      pen.fill();
    })
  );
  const mesh = new Mesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({ map: pictures[0], transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, deck.top + 0.034, -y);
  return { mesh, pictures };
};

/** A thin light around the platter that shows how much has been played. */
const makeRing = () => {
  const [inner, outer] = deck.ring;
  const middle = (inner + outer) / 2;
  const mesh = new Mesh(
    new RingGeometry(inner - 0.012, outer + 0.012, 256, 1),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        part: { value: 0 },
        bright: { value: 0 },
        tint: { value: new Color("#ffffff") },
        middle: { value: middle },
      },
      vertexShader: `
        varying vec2 at;
        void main() {
          at = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float part, bright, middle;
        uniform vec3 tint;
        varying vec2 at;
        void main() {
          float far = length(at);
          // Clockwise from the back, as on the face of a clock.
          float turn = fract(atan(at.x, at.y) / 6.2831853 + 1.0);
          float line = 1.0 - smoothstep(0.006, 0.0105, abs(far - middle));
          float edge = 0.0012;
          float lit = part <= 0.0 ? 0.0 : 1.0 - smoothstep(part - edge, part + edge, turn);
          vec2 tip = middle * vec2(sin(part * 6.2831853), cos(part * 6.2831853));
          float dot_ = part <= 0.0 ? 0.0 : 1.0 - smoothstep(0.02, 0.026, length(at - tip));
          float strong = max(line * mix(0.13, 1.0, lit), dot_);
          gl_FragColor = vec4(tint, strong * bright);
        }`,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(deck.spindle[0], deck.top + 0.014, -deck.spindle[1]);
  return mesh;
};

export const makePrints = () => {
  const markings = makeMarkings();
  const signs = {
    start: makeSign(deck.start, 0.36, play, pause),
    back: makeSign(deck.back, 0.32, skip(-1)),
    next: makeSign(deck.next, 0.32, skip(1)),
  };
  const plates = Object.values(signs).map(({ mesh }) => mesh);
  const ring = makeRing();
  return {
    objects: [markings, ...plates, ring],
    signs: { start: signs.start.mesh, back: signs.back.mesh, next: signs.next.mesh },
    /** Which sign the start button shows. */
    showPlaying: (playing: boolean) => {
      signs.start.mesh.material.map = signs.start.pictures[playing ? 1 : 0];
    },
    /** How far the song is, and how bright the light is, both from 0 to 1. */
    showPart: (part: number, bright: number) => {
      ring.material.uniforms.part.value = part;
      ring.material.uniforms.bright.value = bright;
      for (const { material } of plates) material.opacity = 0.55 + 0.45 * bright;
    },
    /** How much light falls on the lettering, from 0 to 1. */
    light: (bright: number) => {
      markings.material.color.copy(PRINTED).multiplyScalar(bright);
    },
    dispose: () => {
      markings.material.map?.dispose();
      for (const { pictures } of Object.values(signs))
        for (const picture of pictures) picture.dispose();
      for (const mesh of [markings, ...plates, ring]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
};
