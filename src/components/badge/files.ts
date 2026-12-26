import narrowMore from "@fontsource/archivo-narrow/files/archivo-narrow-latin-ext-500-normal.woff2?url";
import narrow from "@fontsource/archivo-narrow/files/archivo-narrow-latin-500-normal.woff2?url";
import { startEngine } from "../shared/engine";
import { bring } from "../shared/files";
import { loadLetters } from "../shared/letters";

const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122";
const MORE = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF";

/** The narrow letters of the card. Only this piece needs them. */
const loadNarrow = async () => {
  if (typeof FontFace === "undefined") return;
  const faces = ([[narrow, LATIN], [narrowMore, MORE]] as const).map(
    ([address, unicodeRange]) => new FontFace("Archivo Narrow", `url(${address})`, { weight: "500", unicodeRange })
  );
  for (const viphou of faces) document.fonts.add(viphou);
  // The second set only comes along when a name needs it.
  await Promise.all([faces[0].load(), loadLetters("600 22px Inter")]);
};

export const loadFiles = async () => {
  const viphou = new Image();
  const address = URL.createObjectURL(new Blob([await bring("viphou.webp")], { type: "image/webp" }));
  viphou.src = address;
  // Without its letters the card is still a card, but not without its photo.
  const [engine] = await Promise.all([startEngine(), viphou.decode(), loadNarrow().catch(() => {})]);
  URL.revokeObjectURL(address);
  return { engine, viphou };
};
