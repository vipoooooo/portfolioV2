import { DirectionalLight, Scene, SpotLight, type WebGLRenderer } from "three";
import { afterEach, expect, it, vi } from "vitest";
import { letGo, sparePhone } from "./memory";

const on = (coarse: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: coarse }));
afterEach(() => void vi.unstubAllGlobals());

const make = () => {
  const [spot, sun, small] = [new SpotLight(), new DirectionalLight(), new SpotLight()];
  for (const light of [spot, sun, small]) {
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.radius = 4;
  }
  small.shadow.mapSize.set(512, 512);
  return { scene: new Scene().add(spot, sun, small), sizes: () => [spot, sun, small].map(({ shadow }) => [shadow.mapSize.x, shadow.mapSize.y, shadow.radius]) };
};

it("makes shadows half as fine on a phone, and a little softer", () => {
  on(true);
  const { scene, sizes } = make();
  sparePhone(scene);
  // Once more changes nothing.
  sparePhone(scene);
  const softer = 4 * Math.sqrt(0.5);
  expect(sizes()).toEqual([[1024, 1024, softer], [1024, 1024, softer], [512, 512, 4]]);
});

it("leaves them alone on a computer", () => {
  on(false);
  const { scene, sizes } = make();
  sparePhone(scene);
  expect(sizes()[0]).toEqual([2048, 2048, 4]);
});

it("really gives the picture back", () => {
  const renderer = { dispose: vi.fn(), forceContextLoss: vi.fn() };
  letGo(renderer as unknown as WebGLRenderer);
  expect(renderer.dispose).toHaveBeenCalledOnce();
  expect(renderer.forceContextLoss).toHaveBeenCalledOnce();
});
