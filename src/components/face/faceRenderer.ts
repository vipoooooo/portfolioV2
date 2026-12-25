import { isNight, onNight } from "../../theme/night";

/**
 * Viphou's face: a picture stretched over a height map, drawn in WebGL and
 * turning towards a pointer close by. The eyes go first and furthest; the head
 * follows a little. A click makes it blink. One hidden canvas draws every copy on the page.
 */
export interface Point {
  x: number;
  y: number;
}

interface Box extends Point {
  width: number;
  height: number;
}

const GRID = 112;
const DEPTH = 0.42;
/** Furthest the head turns, in radians. */
const YAW = 0.27;
const PITCH = 0.13;
/** Furthest the eyes move, in picture pixels. */
const EYE_X = 15;
const EYE_Y = 4.5;
/** Notice a pointer this close to the edge; lose it a little later. */
const NEAR = 170;
const LEAVE = 210;
/** Shortest time the eyes stay shut, so a quick click is still a full blink. */
const BLINK_MS = 120;
/** How long a phone's face keeps looking after the finger lifts. */
const TOUCH_MEMORY_MS = 1200;

const VERTEX = `attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform vec3 r;varying vec2 v;varying vec3 q;varying vec3 o;
mat3 turn(){float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,-d,0.,d,c);}
void main(){mat3 m=turn();vec3 w=m*(p-vec3(0.,0.,.1))+vec3(0.,0.,.1);v=t;q=m*n;o=n;float k=1.0+w.z*.22;gl_Position=vec4(w.xy*2.*r.z*k,-w.z*.8,1.);}`;

/**
 * lids(): how far (0 to 1) `shut` pulls the skin above an eye down over it.
 * Each eye is a pair of curves, upper and lower lid, fitted to the picture. The
 * 7 pixels of lashes keep their width and darken as they meet; the 23 above
 * them stretch. `night`: a warm lamp from above, weaker than the day.
 */
const FRAGMENT = `precision highp float;uniform sampler2D s;uniform sampler2D e;uniform vec2 g;uniform float shut;uniform float night;varying vec2 v;varying vec3 q;varying vec3 o;
vec3 eye(vec2 p,float row){vec2 u=clamp((p-vec2(220.,470.))/vec2(512.,64.),.012,.988);return texture2D(e,vec2(u.x,(u.y+row)*.5)).rgb;}
float curve(float t,vec4 a,float b){return a.x+t*(a.y+t*(a.z+t*(a.w+t*b)));}
vec3 lids(vec2 k){bool left=k.x<472.;float t=(k.x-(left?350.:594.))/44.5;if(abs(t)>=1.)return vec3(k,0.);
float u=left?curve(t,vec4(490.9,-1.4,11.6,4.2),8.):curve(t,vec4(489.,.4,14.6,-1.4),6.7);
float l=left?curve(t,vec4(522.3,.8,-11.1,2.3),-.9):curve(t,vec4(521.,.6,-14.7,-2.1),4.6);
float drop=(max(l-u,0.)+4.*(1.-t*t))*shut,up=u+drop-k.y;if(up<0.||up>30.+drop)return vec3(k,0.);
return vec3(k.x,u-(up<7.?up:7.+(up-7.)*23./(23.+drop)),1.+shut*sqrt(1.-t*t)*(1.-smoothstep(2.5,7.,up)));}
void main(){vec2 k=v*970.-10.;vec3 h=lids(k);vec4 c=texture2D(s,(h.xy+10.)/970.);if(c.a<.5)discard;float lid=eye(k,1.).r*(1.-min(h.z,1.)*step(.001,shut));
c.rgb=mix(c.rgb,vec3(.13,.08,.07),max(h.z-1.,0.)*.8);c.rgb=mix(c.rgb,eye(k-g,0.),eye(k-g,1.).b*lid);c.rgb=mix(c.rgb,vec3(.93,.92,.95),eye(k-g*.7,1.).g*lid);vec3 l=normalize(vec3(.35,.5,.8)),n=normalize(q);
float d=dot(n,l)-dot(normalize(o),l),g=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),36.)*.16;c.rgb=c.rgb*(1.+.55*d)+g;
float lamp=.6+.42*max(dot(n,vec3(.12,.77,.63)),0.);gl_FragColor=vec4(c.rgb*mix(vec3(1.),vec3(1.,.93,.83)*lamp,night),1.);}`;

/** Where a face should look, from -1 to 1 on each axis. */
export const lookAt = (face: Box, pointer: Point | null, wasNear: boolean) => {
  const ahead = { near: false, x: 0, y: 0 };
  if (!pointer) return ahead;

  const dx = pointer.x - face.x - face.width / 2;
  const dy = pointer.y - face.y - face.height / 2;
  const fromEdge = Math.hypot(dx, dy) - face.width / 2;
  if (fromEdge >= (wasNear ? LEAVE : NEAR)) return ahead;

  const reach = Math.hypot(dx, dy, 70);
  return { near: true, x: dx / reach, y: dy / reach };
};

interface FaceState {
  host: HTMLElement;
  size: number;
  busy: boolean;
  canvas: HTMLCanvasElement;
  headX: number;
  headY: number;
  eyeX: number;
  eyeY: number;
  scale: number;
  /** How far the eyes are closed, from 0 to 1. */
  shut: number;
  /** How far the light of the day has given way to a lamp, from 0 to 1. */
  night: number;
  /** Another lamp shines on it, so its own light stays as it is. */
  lit: boolean;
  /** The eyes stay closed until this time. */
  shutUntil: number;
  near: boolean;
  pressed: boolean;
  dirty: boolean;
}

interface Renderer {
  gl: WebGLRenderingContext;
  canvas: HTMLCanvasElement;
  turn: WebGLUniformLocation | null;
  gaze: WebGLUniformLocation | null;
  shut: WebGLUniformLocation | null;
  night: WebGLUniformLocation | null;
  count: number;
}

const faces = new Set<FaceState>();
let renderer: Renderer | null = null;
let starting: Promise<void> | null = null;
let pointer: Point | null = null;
let forgetTimer = 0;
let frame = 0;
let stopNight = () => {};
let lastTime = 0;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** Turns the height map into a grid of points, each with its own normal. */
const buildMesh = (map: HTMLImageElement) => {
  const canvas = document.createElement("canvas");
  canvas.width = map.width;
  canvas.height = map.height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(map, 0, 0);
  const width = map.width;
  const { data } = context.getImageData(0, 0, width, map.height);

  const pixel = (x: number, y: number) => data[(y * width + x) * 4];
  const clamp = (value: number) =>
    Math.min(Math.max(value * width - 0.5, 0), width - 1.001);
  const height = (u: number, v: number) => {
    const x = clamp(u);
    const y = clamp(v);
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const top = pixel(i, j) * (1 - fx) + pixel(i + 1, j) * fx;
    const bottom = pixel(i, j + 1) * (1 - fx) + pixel(i + 1, j + 1) * fx;
    return ((top * (1 - fy) + bottom * fy) / 255) * DEPTH;
  };

  const vertices: number[] = [];
  const indices: number[] = [];
  const e = 1.5 / GRID;
  for (let j = 0; j <= GRID; j++) {
    for (let i = 0; i <= GRID; i++) {
      const u = i / GRID;
      const v = j / GRID;
      const nx = (height(u - e, v) - height(u + e, v)) / (2 * e);
      const ny = (height(u, v + e) - height(u, v - e)) / (2 * e);
      const k = Math.hypot(nx, ny, 1);
      vertices.push(u - 0.5, 0.5 - v, height(u, v), nx / k, ny / k, 1 / k, u, v);
    }
  }
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const a = j * (GRID + 1) + i;
      const b = a + GRID + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return { vertices, indices };
};

const buildRenderer = (
  texture: HTMLImageElement,
  map: HTMLImageElement,
  eyes: HTMLImageElement
): Renderer | null => {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const program = gl?.createProgram();
  const mesh = gl && buildMesh(map);
  if (!gl || !program || !mesh) return null;

  const addShader = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  };
  addShader(gl.VERTEX_SHADER, VERTEX);
  addShader(gl.FRAGMENT_SHADER, FRAGMENT);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(mesh.vertices),
    gl.STATIC_DRAW
  );
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(mesh.indices),
    gl.STATIC_DRAW
  );
  const attribute = (name: string, size: number, offset: number) => {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
  };
  attribute("p", 3, 0);
  attribute("n", 3, 12);
  attribute("t", 2, 24);

  const addTexture = (unit: number, format: number, image: HTMLImageElement) => {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR
    );
  };
  addTexture(gl.TEXTURE0, gl.RGBA, texture);
  addTexture(gl.TEXTURE1, gl.RGB, eyes);
  gl.uniform1i(gl.getUniformLocation(program, "e"), 1);
  gl.enable(gl.DEPTH_TEST);

  canvas.addEventListener("webglcontextlost", () => {
    renderer = null;
    faces.forEach((face) => face.canvas.remove());
  });
  return {
    gl,
    canvas,
    turn: gl.getUniformLocation(program, "r"),
    gaze: gl.getUniformLocation(program, "g"),
    shut: gl.getUniformLocation(program, "shut"),
    night: gl.getUniformLocation(program, "night"),
    count: mesh.indices.length,
  };
};

const draw = (face: FaceState) => {
  const context = face.canvas.getContext("2d");
  if (!renderer || !context) return;
  const { gl, canvas, turn, gaze, shut, night, count } = renderer;
  const shown = face.host.offsetWidth || face.size;
  const size = Math.round(shown * Math.min(devicePixelRatio || 1, 3));
  // Drawn at twice the size, then scaled down, for smooth edges.
  const drawn = Math.min(size * 2, 1024);
  if (face.canvas.width !== size) face.canvas.width = face.canvas.height = size;
  if (canvas.width !== drawn) canvas.width = canvas.height = drawn;

  gl.viewport(0, 0, drawn, drawn);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(turn, face.headX, -face.headY, 0.96 * face.scale);
  gl.uniform2f(gaze, face.eyeX * EYE_X, face.eyeY * EYE_Y);
  gl.uniform1f(shut, face.shut);
  gl.uniform1f(night, face.night);
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

  context.imageSmoothingQuality = "high";
  context.clearRect(0, 0, size, size);
  context.drawImage(canvas, 0, 0, size, size);
  if (!face.canvas.isConnected) face.host.append(face.canvas);
};

const nightFor = (face: { lit: boolean }) => (isNight() && !face.lit ? 1 : 0);

/** Moves one face a step closer to where it should look. */
const advance = (face: FaceState, time: number, dt: number) => {
  let look = { near: false, x: 0, y: 0 };
  if (face.busy) {
    look.x = Math.sin(time / 420) * 0.9;
    look.y = Math.cos(time / 420) * 0.7;
  } else {
    look = lookAt(face.host.getBoundingClientRect(), pointer, face.near);
  }
  face.near = look.near;

  let moving = face.busy;
  const ease = (
    key: "headX" | "headY" | "eyeX" | "eyeY" | "scale" | "shut" | "night",
    goal: number,
    speed: number
  ) => {
    const distance = goal - face[key];
    face[key] += distance * (1 - Math.exp(-dt * speed));
    if (Math.abs(distance) > 0.002) face.dirty = moving = true;
  };
  ease("headX", look.x * YAW, 6);
  ease("headY", look.y * PITCH, 6);
  ease("eyeX", look.x, 17);
  ease("eyeY", look.y, 17);
  ease("night", nightFor(face), 12);
  ease("scale", face.pressed ? 0.9 : 1, 22);
  const closing = time < face.shutUntil;
  ease("shut", face.pressed || closing ? 1 : 0, closing ? 55 : 22);
  if (closing) moving = true;
  return moving;
};

/** Runs only while something moves. */
const tick = (time: number) => {
  const dt = Math.min((time - lastTime) / 1000 || 0.016, 0.04);
  lastTime = time;
  let moving = false;
  for (const face of faces) {
    if (advance(face, time, dt)) moving = true;
    if (face.dirty) {
      draw(face);
      face.dirty = false;
    }
  }
  frame = moving ? requestAnimationFrame(tick) : 0;
};

const wake = () => {
  if (!renderer || frame || faces.size === 0) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(tick);
};

const forget = () => {
  pointer = null;
  wake();
};

const onPointer = (event: PointerEvent) => {
  window.clearTimeout(forgetTimer);
  pointer = { x: event.clientX, y: event.clientY };
  wake();
};

const onLift = (event: PointerEvent) => {
  if (event.pointerType === "mouse") return;
  window.clearTimeout(forgetTimer);
  forgetTimer = window.setTimeout(forget, TOUCH_MEMORY_MS);
};

const listen = () => {
  stopNight = onNight(wake);
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  window.addEventListener("pointerup", onLift);
  window.addEventListener("pointercancel", onLift);
  window.addEventListener("scroll", wake, { passive: true });
  document.documentElement.addEventListener("pointerleave", forget);
};

const stop = () => {
  stopNight();
  window.removeEventListener("pointermove", onPointer);
  window.removeEventListener("pointerdown", onPointer);
  window.removeEventListener("pointerup", onLift);
  window.removeEventListener("pointercancel", onLift);
  window.removeEventListener("scroll", wake);
  document.documentElement.removeEventListener("pointerleave", forget);
  window.clearTimeout(forgetTimer);
  cancelAnimationFrame(frame);
  frame = 0;
  pointer = null;
};

const start = async () => {
  const [texture, map, eyes] = await Promise.all([
    loadImage("/work/face-texture.webp"),
    loadImage("/work/face-depth.png"),
    loadImage("/work/face-eyes.png"),
  ]);
  renderer = buildRenderer(texture, map, eyes);
  faces.forEach(draw);
  wake();
};

/** Brings the still picture inside `host` to life. Returns a cleanup. */
export const addFace = (host: HTMLElement, size: number, busy: boolean, lit = false) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }

  const face: FaceState = {
    host,
    size,
    busy,
    canvas: document.createElement("canvas"),
    headX: 0,
    headY: 0,
    eyeX: 0,
    eyeY: 0,
    scale: 1,
    shut: 0,
    night: nightFor({ lit }),
    lit,
    shutUntil: 0,
    near: false,
    pressed: false,
    dirty: true,
  };
  if (faces.size === 0) listen();
  faces.add(face);
  // Without WebGL, or if a file fails to load, the still picture stays.
  starting ??= start().catch(() => {});
  draw(face);
  wake();

  const button = host.closest<HTMLElement>("a, button") ?? host;
  const blink = () => {
    face.shutUntil = performance.now() + BLINK_MS;
    wake();
  };
  const press = () => {
    face.pressed = true;
    blink();
  };
  const click = (event: MouseEvent) => {
    // A pointer has already blinked by now; the keyboard has not.
    if (event.detail === 0) blink();
  };
  const release = () => {
    face.pressed = false;
    wake();
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("click", click);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
  const resize = new ResizeObserver(() => {
    face.dirty = true;
    wake();
  });
  resize.observe(host);

  return () => {
    resize.disconnect();
    button.removeEventListener("pointerdown", press);
    button.removeEventListener("click", click);
    button.removeEventListener("pointerup", release);
    button.removeEventListener("pointerleave", release);
    button.removeEventListener("pointercancel", release);
    face.canvas.remove();
    faces.delete(face);
    if (faces.size === 0) stop();
  };
};
