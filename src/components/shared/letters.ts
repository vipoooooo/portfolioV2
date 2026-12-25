/** The site's typefaces come from elsewhere, and nothing waits for them longer than this. */
const PATIENCE = 4000;

/** Resolves once the page knows about its typefaces: see index.html. */
const known = () => {
  const link = document.querySelector<HTMLLinkElement>("link[data-letters]");
  if (!link || link.sheet) return Promise.resolve();
  return new Promise<void>((done) => {
    for (const kind of ["load", "error"]) link.addEventListener(kind, () => done(), { once: true });
  });
};

/** Brings typefaces that are drawn on a canvas, where they cannot come in later. */
export const loadLetters = (...faces: string[]) =>
  Promise.race([
    known().then(() => Promise.all(faces.map((face) => document.fonts?.load(face)))).catch(() => {}),
    new Promise<void>((done) => setTimeout(done, PATIENCE)),
  ]);
