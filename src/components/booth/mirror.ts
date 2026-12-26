import { CanvasTexture, LinearMipmapLinearFilter, VideoTexture, type Texture } from "three";
import { cover, type Picture } from "./camera";
import { EVEN, levelsFor } from "./develop";
import { cubeOf, FILMS, FIRST } from "./films";
import { makeMark } from "./mark";
import type { makeModel } from "./model";
import type { Note } from "./words";

type Behind = ReturnType<typeof makeModel>["behind"];

/** Whoever is behind the glass, and the number that is counted in front of them. */
export const makeMirror = (behind: Behind, opening: number[]) => {
  let seen: Picture | null = null;
  /**
   * The mirror is kept while a photo is shown: a new one would be black until
   * the camera gives its next picture.
   */
  const pictures = new Map<Picture["source"], Texture>();
  const textureOf = (source: Picture["source"]) => {
    let picture = pictures.get(source);
    if (!picture) {
      picture = source instanceof HTMLVideoElement ? new VideoTexture(source) : new CanvasTexture(source);
      // A sharp camera has more dots than the glass on a phone, and they would flicker.
      picture.generateMipmaps = true;
      picture.minFilter = LinearMipmapLinearFilter;
      pictures.set(source, picture);
    }
    return picture;
  };
  const forget = () => {
    for (const picture of pictures.values()) picture.dispose();
    pictures.clear();
  };
  const mark = makeMark();
  behind.mark.value = mark.picture;

  /** So rough the grain is on the glass, next to that on the paper. */
  const GRAIN = 1 / 200;
  let light = EVEN;
  let film = FILMS[FIRST];
  const setLevels = () => {
    const [dark, bright] = levelsFor(film, light);
    behind.levels.value.set(dark, bright, 0, 0);
  };
  const setFilm = (next: number) => {
    film = FILMS[next];
    const cube = behind.film.value;
    cube.image.data = cubeOf(film);
    cube.needsUpdate = true;
    behind.grain.value = film.grain * GRAIN;
    setLevels();
  };
  setFilm(FIRST);

  return {
    setFilm,
    /** Null when nobody is there. */
    show: (sitter: Picture | null) => {
      seen = sitter;
      behind.live.value = sitter && textureOf(sitter.source);
      behind.mirrored.value = sitter?.mirrored ? 1 : 0;
      behind.raw.value = sitter?.raw ? 1 : 0;
      if (!sitter) forget();
    },
    /** How dark and how bright the light on the sitter is. */
    setLight: (next: typeof light) => {
      light = next;
      setLevels();
    },
    set: ({ live, count, note, noted }: { live: number; count: number; note: Note | null; noted: number }) => {
      // Without anybody there, the glass is dark behind the words.
      const alone = !behind.live.value && note !== null;
      behind.shown.value = alone ? noted : behind.live.value ? live : 0;
      if (seen && live) {
        const all = seen.size();
        const part = cover(all, opening);
        behind.part.value.set(part.x / all[0], part.y / all[1], part.width / all[0], part.height / all[1]);
        behind.moment.value = (behind.moment.value + 17) % 401;
      }
      behind.marked.value = count || alone ? 1 : 0;
      if (alone) mark.draw(note);
      else if (count) mark.draw(count);
    },
    dispose: () => {
      forget();
      mark.picture.dispose();
    },
  };
};
