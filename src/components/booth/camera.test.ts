import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { cover, openCamera, troubleOf } from "./camera";
import { NAME, saveStrips } from "./save";

const askFor = (answer: () => Promise<unknown>) => {
  const getUserMedia = vi.fn(answer);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  return getUserMedia;
};
const makeTrack = () => Object.assign(new EventTarget(), { stop: vi.fn() });

beforeEach(() => stubBrowser());
afterEach(() => {
  restoreBrowser();
  Reflect.deleteProperty(navigator, "mediaDevices");
  Reflect.deleteProperty(navigator, "canShare");
  Reflect.deleteProperty(navigator, "share");
});

describe("openCamera", () => {
  it("asks for a picture only, never for sound, and stops every track", async () => {
    const tracks = [makeTrack(), makeTrack()];
    const ask = askFor(async () => ({ getTracks: () => tracks }));
    const lost = vi.fn();
    const sitter = await openCamera(lost);
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ audio: false }));
    // An upright part of anything smaller looks bad on the glass.
    expect(ask.mock.lastCall).toMatchObject([{ video: { width: { ideal: 1920 }, height: { ideal: 1440 } } }]);
    sitter.close();
    for (const track of tracks) expect(track.stop).toHaveBeenCalledOnce();
    tracks[0].dispatchEvent(new Event("ended"));
    expect(lost).not.toHaveBeenCalled();
  });

  it("tells when the camera is taken away", async () => {
    const track = makeTrack();
    askFor(async () => ({ getTracks: () => [track] }));
    const lost = vi.fn();
    await openCamera(lost);
    track.dispatchEvent(new Event("ended"));
    expect(lost).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it("lets go of the camera when its picture cannot be shown", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new Error("no"));
    const track = makeTrack();
    askFor(async () => ({ getTracks: () => [track] }));
    await expect(openCamera(() => {})).rejects.toThrow();
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it("knows why there is no picture", async () => {
    await expect(openCamera(() => {})).rejects.toThrow();
    expect(troubleOf(new DOMException("", "NotAllowedError"))).toBe("refused");
    expect(troubleOf(new DOMException("", "NotReadableError"))).toBe("busy");
    expect(troubleOf(new DOMException("", "NotFoundError"))).toBe("none");
    expect(troubleOf("?")).toBe("none");
  });
});

it("cuts the middle out of a picture, wide or high", () => {
  expect(cover([1280, 720], [300, 400])).toEqual({ x: 370, y: 0, width: 540, height: 720 });
  expect(cover([600, 1200], [300, 400])).toEqual({ x: 0, y: 200, width: 600, height: 800 });
});

describe("saveStrips", () => {
  const file = new File(["x"], NAME, { type: "image/jpeg" });
  const onPhone = (phone: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: phone }));
  const share = vi.fn();
  let clicked: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    share.mockReset().mockResolvedValue(undefined);
    Object.assign(navigator, { share, canShare: () => true });
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }));
    clicked = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("opens the share sheet on phones, and downloads elsewhere", async () => {
    onPhone(true);
    expect(await saveStrips([file])).toBe("shared");
    expect(share).toHaveBeenCalledWith({ files: [file] });
    expect(clicked).not.toHaveBeenCalled();
    onPhone(false);
    expect(await saveStrips([file])).toBe("saved");
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("leaves it when someone closes the sheet, and downloads when it fails", async () => {
    onPhone(true);
    share.mockRejectedValueOnce(new DOMException("", "AbortError"));
    expect(await saveStrips([file])).toBe("cancelled");
    expect(clicked).not.toHaveBeenCalled();
    share.mockRejectedValueOnce(new DOMException("", "NotAllowedError"));
    expect(await saveStrips([file])).toBe("saved");
    expect(clicked).toHaveBeenCalledOnce();
  });
});
