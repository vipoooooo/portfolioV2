// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const home = readFileSync("index.html", "utf8");
const of = (name: string) => home.match(new RegExp(`property="${name}"\\s+content="([^"]*)"`))?.[1];

/** How large a JPEG is, from the part of it that says so. */
const sizeOf = (file: Buffer) => {
  for (let at = 2; at < file.length; at += 2 + file.readUInt16BE(at + 2))
    if ([0xc0, 0xc1, 0xc2].includes(file[at + 1])) return [file.readUInt16BE(at + 7), file.readUInt16BE(at + 5)];
};

it("shows a picture when someone shares the link, as large as the page says", () => {
  const picture = readFileSync(`public${new URL(of("og:image")!).pathname}`);
  expect(sizeOf(picture)).toEqual([Number(of("og:image:width")), Number(of("og:image:height"))]);
  // Some chats leave out heavier ones.
  expect(picture.length).toBeLessThan(300_000);
  expect(of("og:image:alt")).toBeTruthy();
});
