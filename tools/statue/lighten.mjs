// Makes the statue that phones get: fewer triangles, and smaller pictures.
// Usage: see README.md next door.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const [from, to] = process.argv.slice(2);
/** How many triangles stay, on the skin and on the broken faces inside. */
const KEEP = { skin: 0.42, inside: 0.2 };
/** How far a triangle may move, as a part of its piece. */
const SLACK = { skin: 0.008, inside: 0.05 };
/**
 * Corners know how far they are from the edge of their piece, and cracks and gold
 * are drawn by that. This is how much a change of it counts.
 */
const EDGE = 0.8;
/** What the numbers are rounded to, out of 65536. */
const STEP = { POSITION: 8, TEXCOORD_0: 32 };
/** Width of each picture, by its place in the file, and its quality. */
const PICTURES = [[1024, 72], [512, 82], [256, 80], [128, 80]];

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const file = await io.read(from);
const root = file.getRoot();

const lighten = (primitive) => {
  const places = primitive.getAttribute("POSITION");
  const count = places.getCount();
  const at = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) at.set(places.getElement(i, []), i * 3);
  const part = primitive.getAttribute("_PART")?.getArray();
  const spot = (i) => `${at[i * 3]},${at[i * 3 + 1]},${at[i * 3 + 2]}`;
  // Where two pieces meet on the skin, both must keep exactly the same corners:
  // the page finds the cracks by them, and a gap would show.
  const owners = new Map();
  const skin = new Set();
  for (let i = 0; i < count; i++) {
    const key = spot(i);
    if (!owners.has(key)) owners.set(key, new Set());
    owners.get(key).add(part ? part[i * 4] : 0);
    if (!part || !part[i * 4 + 1]) skin.add(key);
  }
  const lock = Uint8Array.from({ length: count }, (_, i) => Number(owners.get(spot(i)).size > 1 && skin.has(spot(i))));

  const edge = Float32Array.from({ length: count }, (_, i) => (part ? part[i * 4 + 2] / 255 : 0));

  const groups = new Map();
  const old = primitive.getIndices().getArray();
  for (let i = 0; i < old.length; i += 3) {
    const key = part ? `${part[old[i] * 4]}-${part[old[i] * 4 + 1] ? "inside" : "skin"}` : "0-skin";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(old[i], old[i + 1], old[i + 2]);
  }
  const kept = [];
  for (const [key, indices] of groups) {
    const side = key.split("-")[1];
    const want = Math.max(Math.floor((indices.length * KEEP[side]) / 3) * 3, 3);
    const [fewer] = MeshoptSimplifier.simplifyWithAttributes(
      Uint32Array.from(indices), at, 3, edge, 1, [side === "skin" ? EDGE : 0], lock, want, SLACK[side]
    );
    for (const index of fewer) kept.push(index);
  }
  const indices = Uint32Array.from(kept);
  const [order, unique] = MeshoptEncoder.reorderMesh(indices, true, true);
  for (const semantic of primitive.listSemantics()) {
    const attribute = primitive.getAttribute(semantic);
    const values = attribute.getArray();
    const size = attribute.getElementSize();
    const next = new values.constructor(unique * size);
    const step = STEP[semantic] ?? 1;
    const most = values instanceof Int16Array ? 32767 : 65535;
    for (let i = 0; i < count; i++) {
      if (order[i] >= unique) continue;
      for (let k = 0; k < size; k++) next[order[i] * size + k] = Math.max(Math.min(Math.round(values[i * size + k] / step) * step, most), -most);
    }
    attribute.setArray(next);
  }
  primitive.getIndices().setArray(unique > 65535 ? indices : Uint16Array.from(indices));
  console.log(`${old.length / 3} -> ${indices.length / 3} triangles, ${count} -> ${unique} corners`);
};
for (const mesh of root.listMeshes()) mesh.listPrimitives().forEach(lighten);

await Promise.all(
  root.listTextures().map(async (picture, i) => {
    const [width, quality] = PICTURES[i];
    picture.setImage(await sharp(picture.getImage()).resize(width, width).webp({ quality, effort: 6 }).toBuffer());
  })
);

root.listExtensionsUsed().find((one) => one.extensionName === "EXT_meshopt_compression")?.dispose();
file.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(to, file);
