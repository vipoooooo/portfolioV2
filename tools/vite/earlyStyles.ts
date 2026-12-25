import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

const FILE = "src/components/opening/cord.css";

/** Puts the styles of the very first picture into the page itself. */
export const earlyStyles = (): Plugin => ({
  name: "early-styles",
  transformIndexHtml: {
    order: "post",
    handler: () => [{
      tag: "style",
      children: readFileSync(FILE, "utf8").replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ").trim(),
      injectTo: "head-prepend",
    }],
  },
});
