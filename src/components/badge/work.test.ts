import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forget, HOST, makeCode, makeWork, PATIENCE } from "./work";

const { openCamera, findPerson, cutOut } = vi.hoisted(() => ({ openCamera: vi.fn(), findPerson: vi.fn(), cutOut: vi.fn() }));
vi.mock("../booth/camera", async (load) => ({ ...(await load<object>()), openCamera }));
vi.mock("./person", () => ({ findPerson, readyFinder: async () => {} }));
vi.mock("./photo", () => ({
  cutOut, drawSitter: vi.fn(),
  takePhoto: () => document.createElement("canvas"),
  fadeOut: () => document.createElement("canvas"),
}));

const close = vi.fn();
const start = () => {
  const tell = vi.fn();
  return { tell, work: makeWork({ viphou: document.createElement("canvas"), still: false, tell }) };
};
const flush = () => vi.advanceTimersByTimeAsync(1);
/** From the first tap up to the moment that the photo is taken. */
const pose = async (work: ReturnType<typeof makeWork>) => {
  work.begin();
  void work.askCamera();
  await flush();
  work.countDown();
  for (let i = 0; i < 40; i++) work.step(0.1, i * 100);
};

beforeEach(() => {
  vi.useFakeTimers();
  forget();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  close.mockClear();
  openCamera.mockReset().mockResolvedValue({ source: document.createElement("canvas"), mirrored: true, raw: false, size: () => [4, 3], close });
  findPerson.mockReset().mockResolvedValue(document.createElement("canvas"));
  cutOut.mockReset().mockReturnValue(document.createElement("canvas"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a visitor's card", () => {
  it("starts empty, takes a name, a colour and a signature, and stays for the visit", () => {
    const { work } = start();
    expect(work.card).toBe(HOST);
    work.begin();
    expect(work.card).toMatchObject({ host: false, name: "", strokes: [] });
    work.setName("Dana Rivers of the very long name");
    expect(work.card.name).toHaveLength(22);
    work.setInk("blue");
    work.penDown(50, 350);
    work.penMove(80, 340, 0.02);
    work.penMove(80.5, 340, 0.02);
    work.penUp();
    work.penMove(200, 340, 0.02);
    expect(work.card.strokes).toHaveLength(1);
    expect(work.card.strokes[0]).toHaveLength(2);
    work.done();
    expect(work.phase).toBe("hang");
    // Back from another page.
    expect(start().work.card).toMatchObject({ host: false, ink: "blue" });
  });

  it("gives way to Viphou's card again when nothing was put on it", () => {
    const { work } = start();
    work.begin();
    work.setInk("red");
    work.done();
    expect(work.card).toBe(HOST);
    expect(start().work.card).toBe(HOST);
  });

  it("has a code with the month in it", () => {
    expect(makeCode(new Date(2026, 11, 25), 0)).toBe("12-100");
    expect(makeCode(new Date(2027, 0, 1), 0.9999)).toBe("01-999");
  });
});

describe("the camera", () => {
  it("is only asked for after a press, and is off as soon as the photo is taken", async () => {
    const { work, tell } = start();
    work.begin();
    expect(openCamera).not.toHaveBeenCalled();
    work.done();
    await pose(work);
    expect(tell.mock.calls.filter(([news]) => news === "count")).toHaveLength(3);
    expect(tell).toHaveBeenCalledWith("shoot");
    expect(close).toHaveBeenCalledOnce();
    await flush();
    expect(work.phase).toBe("edit");
    expect(work.photographed).toBe(true);
  });

  it("keeps the whole photo when nobody can be cut out, or when that takes too long", async () => {
    findPerson.mockReturnValue(new Promise(() => {}));
    const { work } = start();
    await pose(work);
    expect(work.phase).toBe("cutting");
    await vi.advanceTimersByTimeAsync(PATIENCE + 10);
    expect(work.phase).toBe("edit");
    expect(work.photographed).toBe(true);
  });

  it("says what is wrong when there is none", async () => {
    openCamera.mockRejectedValue(new DOMException("no", "NotAllowedError"));
    const { work } = start();
    work.begin();
    await work.askCamera();
    expect(work).toMatchObject({ phase: "edit", trouble: "refused" });
  });

  it("goes off when they leave, also when it comes too late", async () => {
    let arrive: (camera: unknown) => void = () => {};
    openCamera.mockReturnValue(new Promise((done) => (arrive = done)));
    const { work } = start();
    work.begin();
    void work.askCamera();
    work.leaveCamera();
    expect(work.phase).toBe("edit");
    arrive({ close });
    await flush();
    expect(close).toHaveBeenCalledOnce();
    expect(work.live).toBe(false);
  });

  it("finishes the photo of a card that already hangs", async () => {
    let find: (mask: unknown) => void = () => {};
    findPerson.mockReturnValue(new Promise((done) => (find = done)));
    const { work } = start();
    await pose(work);
    work.done();
    find(document.createElement("canvas"));
    await flush();
    expect(cutOut).toHaveBeenCalledOnce();
    expect(work.phase).toBe("hang");
  });
});
