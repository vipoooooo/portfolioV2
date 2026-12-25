import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import type { Plugin } from "vite";

const MODULE = "virtual:play-files";
const FOLDER = resolve("src/assets/play");
const ENGINE = resolve("node_modules/@dimforge/rapier3d-compat/rapier_wasm3d_bg.wasm");
/** Where the engine unpacks itself from a very long text. */
const PACKED = /(yield \w+\()\w+\.toByteArray\("[A-Za-z0-9+/=]{100000,}"\)\.buffer\)/;

/** The server sends these smaller than they are. Pictures and sounds are as small as they get. */
const SHRINKS = /\.(glb|json|wasm)$/;

const measure = (path: string) => {
  const bytes = readFileSync(path);
  const sent = SHRINKS.test(path) ? brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : bytes;
  return `size: ${bytes.length}, sent: ${sent.length}`;
};

/**
 * Everything that the pieces on Play download, by name: the address, with a hash
 * in it so that browsers can keep the file, the size, to know how much is still to
 * come, and how much of the visitor's data it takes.
 */
export const playFiles = (): Plugin => ({
  name: "play-files",
  resolveId: (id) => (id === MODULE ? `\0${MODULE}` : null),
  load(id) {
    if (id !== `\0${MODULE}`) return null;
    const files = [...readdirSync(FOLDER).filter((name) => !name.startsWith(".")).map((name) => [name, `${FOLDER}/${name}`]), ["engine.wasm", ENGINE]];
    return [
      ...files.map(([, path], i) => `import url${i} from ${JSON.stringify(`${path}?url&no-inline`)};`),
      `export default {${files.map(([name, path], i) => `${JSON.stringify(name)}: { url: url${i}, ${measure(path)} }`).join(",")}};`,
    ].join("\n");
  },
});

/**
 * The physics engine comes with itself inside its script, as text. That is half as
 * much again to download, and holds up a phone while it is read. This takes the
 * text out, so that `engineBytes` brings the same thing as a file of its own.
 */
export const lightEngine = (): Plugin => ({
  name: "light-engine",
  enforce: "pre",
  config: () => ({ optimizeDeps: { exclude: ["@dimforge/rapier3d-compat"] } }),
  transform(code, id) {
    if (!id.split("?")[0].endsWith("rapier3d-compat/rapier.mjs")) return null;
    if (!PACKED.test(code)) this.error("The physics engine is packed in another way now: see tools/vite/playFiles.ts");
    const from = JSON.stringify(resolve("src/components/shared/engineBytes.ts"));
    return { code: `import { engineBytes } from ${from};\n${code.replace(PACKED, "$1yield engineBytes())")}`, map: null };
  },
});
