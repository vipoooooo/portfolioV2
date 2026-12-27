import { Quaternion, Vector3 } from "three";
import { HOLE } from "../../src/components/badge/body";
import { loadFiles } from "../../src/components/badge/files";
import { STRAP } from "../../src/components/badge/sizes";
import { makeStage } from "../../src/components/badge/stage";
import { makeWork } from "../../src/components/badge/work";

const [WIDTH, HEIGHT] = [1200, 630];
/** Where the card hangs in the picture, and how large it is. */
const SPOT = { x: 896, y: 354, unit: 63.5 };
/** Caught in a small swing, and turned a little towards the name. */
const [SWING, TURN] = [0.075, -0.2];

const { viphou } = await loadFiles();
await document.fonts.ready;
const stage = makeStage(document.querySelector("canvas")!, { radius: 6.1 });
stage.fit(WIDTH, HEIGHT, { hang: SPOT, show: SPOT });
const work = makeWork({ viphou, still: true, tell: () => {} });
stage.front.paint((pen) => work.paint(pen, null));

const swing = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), SWING);
const turn = swing.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), TURN));
const top = HOLE.clone().add(new Vector3(0, STRAP.length, 0));
const swung = (point: Vector3) => point.sub(top).applyQuaternion(swing).add(top);
await stage.warm(true, () => {});
stage.draw(
  {
    card: { at: swung(new Vector3()), turn },
    strap: { at: swung(HOLE.clone().add(new Vector3(0, STRAP.length / 2, 0))), turn },
    reel: swung(top.clone().add(new Vector3(0, 8, 0))),
  },
  { dark: 1, lamp: 1 }
);
document.body.dataset.ready = "";
