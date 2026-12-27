import type { Plugin } from "vite";

const HOME = "https://viphou.vercel.app/";
const TITLE = "Viphou’s photo booth";
const TEXT = "Take a strip of four, and pick your film. The photos stay on your device.";

/** What changes in the head of the page, by the tag that has it. */
const NEW: [tag: RegExp, value: string][] = [
  [/(<title>)[^<]*/, TITLE],
  [/(<meta\s+name="description"\s+content=")[^"]*/, TEXT],
  [/(<meta\s+property="og:url"\s+content=")[^"]*/, `${HOME}booth`],
  [/(<meta\s+property="og:title"\s+content=")[^"]*/, TITLE],
  [/(<meta\s+property="og:description"\s+content=")[^"]*/, TEXT],
  [/(<meta\s+property="og:image"\s+content=")[^"]*/, `${HOME}global/og-booth.jpg`],
  [/(<meta\s+property="og:image:alt"\s+content=")[^"]*/, "Viphou’s photo booth"],
];

export const forBooth = (page: string) =>
  NEW.reduce((html, [tag, value]) => {
    if (!tag.test(html)) throw new Error(`The page has no ${tag}`);
    return html.replace(tag, (_, before: string) => before + value);
  }, page);

/**
 * Apps that show a preview of a link only read the page as it was sent, without
 * running it. So the booth gets a page of its own: the same one, with another
 * title, text and picture. vercel.json sends it for /booth.
 */
export const boothPage = (): Plugin => ({
  name: "booth-page",
  enforce: "post",
  generateBundle: {
    order: "post",
    handler(_, bundle) {
      const page = bundle["index.html"];
      if (page?.type !== "asset") return;
      this.emitFile({ type: "asset", fileName: "booth.html", source: forBooth(String(page.source)) });
    },
  },
});
