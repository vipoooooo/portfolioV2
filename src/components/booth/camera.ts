/** Why there is no picture: no camera at all, not allowed, or in use elsewhere. */
export type Trouble = "none" | "refused" | "busy";

/**
 * As sharp as cameras on laptops and phones usually get. Only an upright part
 * of it is used, so of a smaller picture hardly anything would be left. Asking
 * for a landscape one also suits phones held upright.
 */
const WISH: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1440 } },
};

const REASONS: Record<string, Trouble> = {
  NotAllowedError: "refused",
  SecurityError: "refused",
  NotReadableError: "busy",
  AbortError: "busy",
};
/** What a browser calls an error, for telling them apart. */
export const nameOf = (error: unknown) => String((error as { name?: unknown } | null | undefined)?.name);
export const troubleOf = (error: unknown): Trouble => REASONS[nameOf(error)] ?? "none";

/** What is behind the glass: the camera, or a photo just taken. */
export interface Picture {
  source: HTMLVideoElement | HTMLCanvasElement;
  /** Whether left and right have to change places, as in a mirror. */
  mirrored: boolean;
  /** Whether it comes in colour, and still has to be developed. */
  raw: boolean;
  /** Its width and height, in dots. They change when a phone is turned. */
  size: () => [width: number, height: number];
}
/** Who sits in the booth. */
export interface Sitter extends Picture {
  close: () => void;
}

/**
 * Turns the camera on. Nothing is recorded or sent; the picture only goes to
 * the glass and to four small canvases. `close` turns it off for good.
 */
export const openCamera = async (onLost: () => void): Promise<Sitter> => {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("No camera");
  const stream = await navigator.mediaDevices.getUserMedia(WISH);
  const video = document.createElement("video");
  const close = () => {
    for (const track of stream.getTracks()) {
      track.removeEventListener("ended", lost);
      track.stop();
    }
    video.pause();
    video.srcObject = null;
  };
  // Pulled out, or taken away by the browser.
  const lost = () => {
    close();
    onLost();
  };
  for (const track of stream.getTracks()) track.addEventListener("ended", lost);
  video.muted = video.playsInline = true;
  video.srcObject = stream;
  try {
    await video.play();
  } catch (error) {
    close();
    throw error;
  }
  return {
    source: video,
    mirrored: true,
    raw: true,
    size: () => [video.videoWidth || 4, video.videoHeight || 3],
    close,
  };
};

/** The part of a picture that fills a frame, without stretching it. */
export const cover = ([wide, high]: number[], [width, height]: number[]) => {
  const one = Math.min(wide / width, high / height);
  const [w, h] = [width * one, height * one];
  return { x: (wide - w) / 2, y: (high - h) / 2, width: w, height: h };
};
