import SAMPLE from "../../assets/play/booth-sample.webp";
import type { Picture } from "./camera";
import { EVEN, type Light } from "./develop";
import type { Photo } from "./scene";

/** So long a film can be seen after the last turn of the dial, in seconds. */
const STAYS = 5;
const NEAR = 0.004;

/** A picture that stands still, to see a film on. */
const still = (source: HTMLCanvasElement): Picture => ({
  source, mirrored: false, raw: true, size: () => [source.width, source.height],
});

/** Something colourful, for as long as there are no photos of anyone. */
const loadSample = async () => {
  const picture = new Image();
  picture.src = SAMPLE;
  await picture.decode();
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [picture.naturalWidth, picture.naturalHeight];
  sheet.getContext("2d")?.drawImage(picture, 0, 0);
  return sheet;
};

/**
 * Turning the dial lights the glass for a moment, with a picture on that film:
 * the last photo of whoever sat there, or else a still life.
 */
export class Trial {
  /** From 0 to 1. */
  shown = 0;
  private left = 0;
  private sample: HTMLCanvasElement | null = null;
  private readonly calm: boolean;
  private readonly show: (picture: Picture, light: Light) => void;

  constructor(show: Trial["show"], calm = false) {
    this.show = show;
    this.calm = calm;
  }

  /** Gets the still life, so that it is there with the first turn. */
  async prepare() {
    this.sample ??= await loadSample();
  }

  start(photo?: Photo) {
    this.left = STAYS;
    if (photo) return this.show(still(photo.raw), photo.light);
    if (this.sample) return this.show(still(this.sample), EVEN);
    // It is still on its way.
    this.prepare().then(() => this.left > 0 && this.sample && this.show(still(this.sample), EVEN), () => (this.left = 0));
  }

  /** Someone sits down, or leaves. */
  stop() {
    this.left = this.shown = 0;
  }

  get resting() {
    return this.left === 0 && this.shown === 0;
  }

  /** Tells when it has just gone out. */
  step(seconds: number) {
    if (this.resting) return false;
    this.left = Math.max(this.left - seconds, 0);
    const to = this.left ? 1 : 0;
    const next = this.calm ? to : to + (this.shown - to) * Math.exp(-(to ? 14 : 5) * seconds);
    this.shown = Math.abs(next - to) < NEAR ? to : next;
    return this.resting;
  }
}
