// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { forBooth } from "../../tools/vite/boothPage";

const home = readFileSync("index.html", "utf8");

it("gives the link to the booth its own title, text and picture", () => {
  const page = forBooth(home);
  const of = (name: string) => page.match(new RegExp(`(?:property|name)="${name}"\\s+content="([^"]*)"`))?.[1];
  expect(page).toContain("<title>Viphou’s photo booth</title>");
  expect(of("og:title")).toBe("Viphou’s photo booth");
  expect(of("og:url")).toBe("https://viphou.vercel.app/booth");
  expect(of("og:description")).toBe(of("description"));
  expect(existsSync(`public/${new URL(of("og:image")!).pathname}`)).toBe(true);
  expect(of("og:image:alt")).toBe("Viphou’s photo booth");
  // Everything else is the same page.
  expect(page.slice(page.indexOf("<body>"))).toBe(home.slice(home.indexOf("<body>")));
});

it("is what the server sends for that link, before anything else", () => {
  const { rewrites } = JSON.parse(readFileSync("vercel.json", "utf8"));
  expect(rewrites[0]).toEqual({ source: "/booth", destination: "/booth.html" });
});
