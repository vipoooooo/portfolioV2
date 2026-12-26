import { nameOf } from "./camera";

export const NAME = "photo-strip.jpg";
export type Saved = "saved" | "shared" | "cancelled";

/** Photos are many times lighter this way, and look the same. */
const kindOf = (name: string) => (name.endsWith(".jpg") ? "image/jpeg" : "image/png");

/** Several strips have a number each. */
export const nameFor = (i: number, all: number) => (all > 1 ? NAME.replace(".", `-${i + 1}.`) : NAME);

/** A picture as a file. It is made ahead, because sharing cannot wait for it. */
export const toFile = (strip: HTMLCanvasElement, name = NAME) =>
  new Promise<File>((done, fail) =>
    strip.toBlob(
      (picture) => (picture ? done(new File([picture], name, { type: kindOf(name) })) : fail(new Error("No picture"))),
      kindOf(name),
      0.94
    )
  );

const download = (file: File) => {
  const address = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = address;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari still reads it for a moment after the click.
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
};

/**
 * Phones have no folder that people look in, so there the share sheet opens,
 * with "Save image" in it. Everywhere else the file is downloaded.
 */
export const saveStrips = async (files: File[]): Promise<Saved> => {
  const onPhone = window.matchMedia("(pointer: coarse)").matches;
  if (onPhone && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return "shared";
    } catch (error) {
      if (nameOf(error) === "AbortError") return "cancelled";
      // Not allowed right now: the plain way still works.
    }
  }
  for (const [i, file] of files.entries()) {
    // Browsers lose some of them when they all come at once.
    if (i) await new Promise((done) => setTimeout(done, 250));
    download(file);
  }
  return "saved";
};
