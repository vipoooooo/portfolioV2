import {
  CanvasTexture, Mesh, MeshBasicMaterial, NeutralToneMapping, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace,
  WebGLRenderer, type Camera,
} from "three";
import { throwShadows } from "../shared/shadows";
import { edgesOf, type Frame, type Turned } from "./gaze";

/** How a machine stands while it turns; its front is the machine's own. */
export type Turning = Omit<Turned, "front">;

/** What one machine needs of the hall that it stands in. */
export interface Stand {
  renderer: WebGLRenderer;
  /** Whether it is the one in front. */
  on: () => boolean;
  /** Draws it, alone or, while it turns, together with the other one. */
  render: (scene: Scene, camera: Camera, frame: Frame, turning: Turning | null) => void;
  /** Draws what stands in front again, after something else was drawn. */
  refresh: () => void;
}

/** What the hall needs of a machine. */
export interface Machine {
  /** Whether nobody is using it, so that it may be turned away. */
  free: () => boolean;
  /** Draws it as it is now. */
  paint: (turning: Turning | null) => void;
  /** It came to the front, or it left. */
  face: (on: boolean) => void;
  stop: () => void;
}

/** All in seconds. Heavy things start slowly, and stop slowly. */
export const TURN = 1.25;
const QUARTER = Math.PI / 2;
/** How far the eye steps back when a corner points at it. */
const BACK = { wide: 0.34, tall: 0.55 };

const heavy = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2);

/** Where both machines are, for one part of the turn from 0 to 1. */
export const turningAt = (part: number, way: 1 | -1, tall = false): [leaving: Turning, coming: Turning] => {
  const t = heavy(part);
  const back = 1 + BACK[tall ? "tall" : "wide"] * Math.sin(Math.PI * t);
  return [{ angle: way * QUARTER * t, back }, { angle: way * QUARTER * (t - 1), back }];
};

/** The empty hall behind the machines: a wall, a floor, and a soft shadow. */
const makeGround = () => {
  const paint = (wall: string, floor: string, shade: number) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [512, 512];
    const pen = canvas.getContext("2d");
    if (pen) {
      const down = pen.createLinearGradient(0, 0, 0, 512);
      down.addColorStop(0, wall);
      down.addColorStop(0.78, wall);
      down.addColorStop(0.86, floor);
      down.addColorStop(1, floor);
      pen.fillStyle = down;
      pen.fillRect(0, 0, 512, 512);
      pen.translate(256, 462);
      pen.scale(1, 0.13);
      const under = pen.createRadialGradient(0, 0, 60, 0, 0, 250);
      under.addColorStop(0, `rgb(20 12 6 / ${shade})`);
      under.addColorStop(1, "rgb(20 12 6 / 0)");
      pen.fillStyle = under;
      pen.fillRect(-256, -256, 512, 512);
    }
    const picture = new CanvasTexture(canvas);
    picture.colorSpace = SRGBColorSpace;
    return picture;
  };
  const [day, night] = [paint("#f6f4ef", "#e6e1d8", 0.42), paint("#1b1816", "#100e0c", 0.7)];
  const wall = new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ map: day, toneMapped: false, depthTest: false, depthWrite: false }));
  const scene = new Scene();
  scene.add(wall);
  return {
    scene,
    camera: new OrthographicCamera(-1, 1, 1, -1, -1, 1),
    set: (dark: boolean) => {
      wall.material.map = dark ? night : day;
    },
    dispose: () => {
      for (const thing of [day, night, wall.geometry, wall.material]) thing.dispose();
    },
  };
};

interface Parts {
  canvas: HTMLCanvasElement;
  still: boolean;
  isNight: () => boolean;
  /** The machines begin to move, with this one coming. */
  onTurn: (coming: number) => void;
}

/** One canvas for all machines. Only one stands in front, unless they turn. */
export const makeHall = ({ canvas, still, isNight, onTurn }: Parts) => {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  throwShadows(renderer);
  // Only drawn again when something that throws a shadow has moved.
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;
  const ground = makeGround();
  const machines: (Machine | undefined)[] = [];
  let at = 0;
  let frame = 0;
  let turning = false;

  let size = "";
  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const now = [width, height, window.devicePixelRatio].join();
    if (!width || !height || now === size) return;
    size = now;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
  };
  fit();

  const settle = (next: number) => {
    at = next;
    turning = false;
    frame = 0;
    machines[at]?.face(true);
    machines[at]?.paint(null);
  };

  return {
    fit,
    get at() {
      return at;
    },
    /** A place in the hall, for the machine with this number. */
    stand: (number: number): Stand => ({
      renderer,
      on: () => at === number && !turning,
      render: (scene, camera, front, turned) => {
        renderer.clippingPlanes = turned ? edgesOf(front) : [];
        renderer.autoClear = !turned;
        renderer.render(scene, camera);
        renderer.autoClear = true;
        renderer.clippingPlanes = [];
      },
      refresh: () => {
        if (!turning) machines[at]?.paint(null);
      },
    }),
    put: (number: number, machine: Machine) => {
      machines[number] = machine;
    },
    /** Whether the other machine is there, and nobody uses this one. */
    canTurn: (next: number) => !turning && next !== at && Boolean(machines[next]) && Boolean(machines[at]?.free()),
    /** Turns the block so that another machine comes to the front. */
    turn(next: number, way: 1 | -1) {
      if (!this.canTurn(next)) return false;
      const [leaving, coming] = [machines[at]!, machines[next]!];
      leaving.face(false);
      onTurn(next);
      if (still) {
        settle(next);
        return true;
      }
      turning = true;
      let began = 0;
      const tick = (time: number) => {
        began ||= time;
        const part = Math.min((time - began) / 1000 / TURN, 1);
        if (part === 1) return settle(next);
        ground.set(isNight());
        renderer.autoClear = true;
        renderer.render(ground.scene, ground.camera);
        // Both are sides of one block, so what is nearer hides the rest.
        const [out, into] = turningAt(part, way, canvas.clientWidth < canvas.clientHeight);
        // The red wall leaves no depth behind, so it has to come last.
        const sides: [Machine, Turning][] = [[leaving, out], [coming, into]];
        if (next > at) sides.reverse();
        for (const [machine, turned] of sides) machine.paint(turned);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return true;
    },
    stop: () => {
      cancelAnimationFrame(frame);
      for (const machine of machines) machine?.stop();
      ground.dispose();
      renderer.dispose();
    },
  };
};
export type Hall = ReturnType<typeof makeHall>;
