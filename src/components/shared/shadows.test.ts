import { BasicShadowMap, PCFShadowMap, type WebGLRenderer } from "three";
import { beforeEach, expect, it, vi } from "vitest";

/** A graphics card that gives `answer` when it is asked about the depth. */
const makeRenderer = (answer: number) => ({
  shadowMap: { enabled: false, type: PCFShadowMap as number },
  setRenderTarget: vi.fn(),
  clear: vi.fn(),
  render: vi.fn(),
  readRenderTargetPixels: vi.fn((...[, , , , , pixel]: [unknown, number, number, number, number, Uint8Array]) => void pixel.fill(answer)),
});
let throwShadows: (renderer: WebGLRenderer) => void;
const use = (renderer: ReturnType<typeof makeRenderer>) => throwShadows(renderer as unknown as WebGLRenderer);

beforeEach(async () => {
  vi.resetModules();
  ({ throwShadows } = await import("./shadows"));
});

it("throws soft shadows where the graphics card can, and asks it only once", () => {
  const [one, two] = [makeRenderer(255), makeRenderer(255)];
  use(one);
  use(two);
  expect(one.shadowMap).toEqual({ enabled: true, type: PCFShadowMap });
  expect(two.shadowMap).toEqual({ enabled: true, type: PCFShadowMap });
  expect(two.render).not.toHaveBeenCalled();
  // What follows is drawn on the page again.
  expect(one.setRenderTarget).toHaveBeenLastCalledWith(null);
});

it("throws hard ones where everything would be in the shadow", () => {
  const [one, two] = [makeRenderer(0), makeRenderer(0)];
  use(one);
  use(two);
  expect(one.shadowMap).toEqual({ enabled: true, type: BasicShadowMap });
  expect(two.shadowMap).toEqual({ enabled: true, type: BasicShadowMap });
});
