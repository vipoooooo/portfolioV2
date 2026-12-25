import { MeshStandardMaterial, Vector3 } from "three";
import { afterEach, beforeEach, expect, it } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { SIZES } from "./parts";
import { makeTray } from "./tray";

beforeEach(() => stubBrowser());
afterEach(restoreBrowser);

it.each(["wide", "tall"] as const)("hides the strip above the opening of the %s booth", (layout) => {
  const sizes = SIZES[layout];
  const renderer = { localClippingEnabled: false };
  const paper = new MeshStandardMaterial();
  makeTray(renderer, paper, sizes);
  // Without this the renderer pays no attention to where the paper is cut.
  expect(renderer.localClippingEnabled).toBe(true);
  const top = sizes.tray[1] + sizes.mouth[1] / 2;
  const [cut] = paper.clippingPlanes ?? [];
  expect(cut.distanceToPoint(new Vector3(0, top + 0.01, 0))).toBeLessThan(0);
  expect(cut.distanceToPoint(new Vector3(0, top - 0.01, 0))).toBeGreaterThan(0);
});
