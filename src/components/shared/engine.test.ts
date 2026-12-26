// @vitest-environment node
import { expect, it } from "vitest";
import { startEngine } from "./engine";

it("keeps a world alive that was made while another piece started the engine too", async () => {
  // As the card and the statue do, on a phone that brings both at once.
  const first = startEngine();
  const second = startEngine();
  const engine = await first;
  const world = new engine.World({ x: 0, y: -10, z: 0 });
  const body = world.createRigidBody(engine.RigidBodyDesc.dynamic().setAdditionalMass(1));
  world.step();
  await second;
  await new Promise((done) => setTimeout(done, 50));
  world.step();
  expect(body.linvel().y).toBeLessThan(-0.2);
  world.free();
});
