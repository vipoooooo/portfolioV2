import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { bring, bringLater, loadCode, OutdatedPage, partOf, sentFor, STALL, watchFiles } from "./files";

const { files } = vi.hoisted(() => ({ files: {} as Record<string, { url: string; size: number; sent: number }> }));
vi.mock("virtual:play-files", () => ({ default: files }));

let count = 0;
/** Every test has files of its own, since what has come is kept. */
const make = (size = 100) => {
  const name = `file-${++count}`;
  files[name] = { url: `/${name}`, size, sent: size / 2 };
  return name;
};
/** An answer that comes in parts, when the test says so. */
const answer = () => {
  let send!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (controller) => void (send = controller) });
  return { response: new Response(body), part: (size: number) => send.enqueue(new Uint8Array(size)), end: () => send.close() };
};
const whole = (size = 100) => new Response(new Uint8Array(size));
const get = vi.fn<(url: string, options: RequestInit) => Promise<Response>>();
const pass = (time: number) => vi.advanceTimersByTimeAsync(time);
const online = (is: boolean) => Object.defineProperty(navigator, "onLine", { configurable: true, value: is });

beforeEach(() => {
  vi.useFakeTimers();
  get.mockReset();
  vi.stubGlobal("fetch", get);
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "onLine");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("knows how much of several files has come, and asks for each only once", async () => {
  const [one, two] = [make(300), make(100)];
  const [first, second] = [answer(), answer()];
  get.mockResolvedValueOnce(first.response).mockResolvedValueOnce(second.response);
  const seen: number[] = [];
  const stop = watchFiles(() => seen.push(partOf([one, two])));
  const both = Promise.all([bring(one), bring(two), bring(one)]);
  expect(partOf([one, two])).toBe(0);
  first.part(100);
  await pass(0);
  expect(partOf([one, two])).toBe(0.25);
  first.part(200);
  second.part(100);
  first.end();
  second.end();
  await pass(0);
  const [bytes] = await both;
  expect(bytes.byteLength).toBe(300);
  expect(partOf([one, two])).toBe(1);
  expect(seen.length).toBeGreaterThan(2);
  expect(get).toHaveBeenCalledTimes(2);
  stop();
});

it("says what is still to be downloaded, as small as it is sent", async () => {
  const [one, two] = [make(300), make(100)];
  expect(sentFor([one, two])).toBe(200);
  get.mockResolvedValueOnce(whole(300));
  await bring(one);
  expect(sentFor([one, two])).toBe(50);
});

it("tries again by itself when the connection drops", async () => {
  const name = make();
  get.mockRejectedValueOnce(new TypeError("Load failed")).mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(whole());
  const file = bring(name);
  await pass(10_000);
  expect((await file).byteLength).toBe(100);
  expect(get).toHaveBeenCalledTimes(3);
});

it("gives up on a download that has stopped moving, and starts it anew", async () => {
  const name = make();
  const stuck = answer();
  get.mockImplementationOnce(async (_, { signal }) => {
    signal!.addEventListener("abort", () => stuck.end());
    return stuck.response;
  }).mockResolvedValueOnce(whole());
  const file = bring(name);
  stuck.part(40);
  await pass(STALL - 100);
  expect(get).toHaveBeenCalledOnce();
  stuck.part(20);
  await pass(STALL - 100);
  // It is slow, but it moves.
  expect(get).toHaveBeenCalledOnce();
  await pass(3000);
  expect((await file).byteLength).toBe(100);
  expect(get).toHaveBeenCalledTimes(2);
});

it("does not take a page for a file, and says so in the end", async () => {
  const name = make();
  get.mockImplementation(async () => new Response("<!DOCTYPE html>", { headers: { "content-type": "text/html" } }));
  const file = bring(name);
  const failed = expect(file).rejects.toThrow();
  await pass(60_000);
  await failed;
  // Whoever asks again gets a new try.
  get.mockResolvedValue(whole());
  expect((await bring(name)).byteLength).toBe(100);
});

it("waits for the connection to come back, however long that takes", async () => {
  const name = make();
  online(false);
  get.mockRejectedValue(new TypeError("offline"));
  const file = bring(name);
  await pass(120_000);
  expect(get.mock.calls.length).toBeLessThanOrEqual(1);
  online(true);
  get.mockResolvedValue(whole());
  window.dispatchEvent(new Event("online"));
  await pass(5000);
  expect((await file).byteLength).toBe(100);
});

it("tries the code again too, and says when only a new page can help", async () => {
  const flaky = vi.fn().mockRejectedValueOnce(new TypeError("no")).mockResolvedValue({ ok: true });
  const code = loadCode(flaky);
  await pass(5000);
  expect(await code).toEqual({ ok: true });
  const gone = loadCode(() => Promise.reject(new TypeError("no")));
  const failed = expect(gone).rejects.toBeInstanceOf(OutdatedPage);
  await pass(60_000);
  await failed;
});

it("brings what may be needed later only while nobody waits for anything", async () => {
  const [now, next, last] = [make(), make(), make()];
  const first = answer();
  get.mockResolvedValueOnce(first.response).mockImplementation(async () => whole());
  const file = bring(now);
  bringLater([next, last, next]);
  await pass(1000);
  expect(get).toHaveBeenCalledOnce();
  first.part(100);
  first.end();
  await file;
  await pass(0);
  expect(get.mock.calls.map(([url]) => url)).toEqual([`/${now}`, `/${next}`, `/${last}`]);
});
