import { ACROSS, DOWN, LONG, POINTS, type Cloth } from "./cloth";

/** The flag on the page, in pixels, and the free room around it for its waves. */
export const HIGH = 62;
export const ROOM = 26;
export const SIZE = { wide: Math.round(HIGH * LONG) + 2 * ROOM, high: HIGH + 2 * ROOM };

/** It is seen a little from below and from the side, as a flag on a mast is. */
const PITCH = 0.42;
const YAW = 0.3;
const [cp, sp, cy, sy] = [Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW), Math.sin(YAW)];
const ROW = ACROSS + 1;

const VERTEX = `
  attribute vec3 place;
  attribute vec3 facing;
  attribute vec2 spot;
  attribute float hollow;
  varying vec3 vFacing;
  varying vec2 vSpot;
  varying float vHollow;
  void main() {
    vFacing = facing;
    vSpot = spot;
    vHollow = hollow;
    gl_Position = vec4(place, 1.0);
  }`;

const FRAGMENT = `
  precision highp float;
  uniform sampler2D print;
  varying vec3 vFacing;
  varying vec2 vSpot;
  varying float vHollow;
  void main() {
    vec3 n = normalize(vFacing);
    // The sun is behind the flag's shoulder: high up, to the left.
    vec3 sun = normalize(vec3(-0.62, 0.55, 0.56));
    float side = n.z < 0.0 ? -1.0 : 1.0;
    float front = dot(n * side, sun);
    vec3 dye = pow(texture2D(print, vSpot, -0.8).rgb, vec3(2.2));

    // Threads, and the hem that is sewn all around.
    vec2 weave = sin(vSpot * vec2(150.0, 96.0) * 3.14159);
    dye *= 1.0 + 0.045 * weave.x * weave.y;
    vec2 edge = min(vSpot, 1.0 - vSpot) * vec2(${LONG.toFixed(4)}, 1.0);
    float hem = min(edge.x, edge.y);
    dye *= 1.0 - 0.2 * (1.0 - smoothstep(0.02, 0.028, hem));
    dye *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.006, abs(hem - 0.026)));

    float direct = max(front, 0.0);
    // Where the sun is on the other side, some of it comes through the cloth.
    float through = max(-front, 0.0);
    float sky = 0.5 + 0.5 * n.y * side;
    vec3 light = vec3(1.0, 0.95, 0.87) * pow(direct, 1.25) * 1.45 + vec3(0.62, 0.72, 0.9) * (0.1 + 0.14 * sky);
    vec3 seen = dye * light * vHollow + dye * dye * through * vec3(0.9, 0.75, 0.6);
    // A dull shine, as of nylon.
    vec3 middle = normalize(sun + vec3(0.0, 0.0, 1.0));
    seen += 0.05 * pow(max(dot(n * side, middle), 0.0), 18.0) * vHollow;
    gl_FragColor = vec4(pow(seen, vec3(1.0 / 2.2)), 1.0);
  }`;

export interface Pen {
  draw: (cloth: Cloth) => void;
}

/** The picture on a square that graphics cards can shrink nicely. */
const printOf = (picture: HTMLImageElement) => {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 512;
  sheet.getContext("2d")?.drawImage(picture, 0, 0, 512, 512);
  return sheet;
};

/** Nothing comes back where the browser has no graphics card to draw with. */
export const makePen = (canvas: HTMLCanvasElement, picture: HTMLImageElement): Pen | null => {
  const dots = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  canvas.width = SIZE.wide * dots;
  canvas.height = SIZE.high * dots;
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, printOf(picture));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  /** For every point: where it is, where it faces, its spot on the print, and how deep in a fold. */
  const EACH = 9;
  const data = new Float32Array(POINTS * EACH);
  for (let k = 0; k < POINTS; k++) data.set([(k % ROW) / ACROSS, Math.floor(k / ROW) / DOWN], k * EACH + 6);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let from = 0;
  for (const [name, size] of [["place", 3], ["facing", 3], ["spot", 2], ["hollow", 1]] as const) {
    const where = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, size, gl.FLOAT, false, EACH * 4, from * 4);
    from += size;
  }
  const corners: number[] = [];
  for (let j = 0; j < DOWN; j++)
    for (let i = 0; i < ACROSS; i++) {
      const k = j * ROW + i;
      corners.push(k, k + ROW, k + 1, k + 1, k + ROW, k + ROW + 1);
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const turned = new Float32Array(POINTS * 3);
  /** From the side first, then from below. */
  const turn = (list: Float32Array, k: number, middle: number) => {
    const [x, y, z] = [list[k * 3] - middle, list[k * 3 + 1], list[k * 3 + 2]];
    const back = z * cy - x * sy;
    return [x * cy + z * sy, y * cp + back * sp, back * cp - y * sp] as const;
  };
  return {
    draw: (cloth) => {
      for (let k = 0; k < POINTS; k++) turned.set(turn(cloth.at, k, LONG / 2), k * 3);
      for (let k = 0; k < POINTS; k++) {
        const [x, y, z] = [turned[k * 3], turned[k * 3 + 1], turned[k * 3 + 2]];
        const near = 1 + z * 0.12;
        data.set([(x * near * 2 * HIGH) / SIZE.wide, (y * near * 2 * HIGH) / SIZE.high, -z * 0.4], k * EACH);
        data.set(turn(cloth.normals, k, 0), k * EACH + 3);
        // Lower than the cloth on both sides of it: less light gets there.
        const i = k % ROW;
        const [l, r] = [k - Math.min(i, 4), k + Math.min(ACROSS - i, 4)];
        const deep = (turned[l * 3 + 2] + turned[r * 3 + 2]) / 2 - z;
        data[k * EACH + 8] = Math.min(Math.max(1 - deep * 7, 0.55), 1.12);
      }
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
    },
  };
};
