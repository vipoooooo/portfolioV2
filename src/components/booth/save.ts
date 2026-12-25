import { nameOf } from "./camera";

export const NAME = "photo-strip.png";
export type Saved = "saved" | "shared" | "cancelled";

/** The strip as a file. It is made ahead, because sharing cannot wait for it. */
export const toFile = (strip: HTMLCanvasElement, name = NAME) =>
  new Promise<File>((done, fail) =>
    strip.toBlob(
      (picture) => (picture ? done(new File([picture], name, { type: "image/png" })) : fail(new Error("No picture"))),
      "image/png"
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
export const saveStrip = async (file: File): Promise<Saved> => {
  const onPhone = window.matchMedia("(pointer: coarse)").matches;
  if (onPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (error) {
      if (nameOf(error) === "AbortError") return "cancelled";
      // Not allowed right now: the plain way still works.
    }
  }
  download(file);
  return "saved";
};
