import files from "virtual:play-files";

/** Nothing came for so long, so this try is over, in milliseconds. */
export const STALL = 15_000;
/** How long to wait before each new try. */
const PAUSES = [800, 2500, 6000];

const sleep = (long: number) => new Promise<void>((done) => setTimeout(done, long));
/** Trying without a connection is no use, so this waits until there is one. */
const connected = () =>
  navigator.onLine !== false
    ? Promise.resolve()
    : new Promise<void>((done) => window.addEventListener("online", () => done(), { once: true }));

const insist = async <Result>(go: () => Promise<Result>): Promise<Result> => {
  for (let i = 0; ; i++) {
    await connected();
    try {
      return await go();
    } catch (error) {
      if (navigator.onLine === false) i = -1;
      else if (i >= PAUSES.length) throw error;
      else await sleep(PAUSES[i]);
    }
  }
};

/** How many bytes of each file are here. */
const here = new Map<string, number>();
/** What is coming, or has come and is still needed. */
const coming = new Map<string, Promise<ArrayBuffer>>();

const listeners = new Set<() => void>();
/** Calls `tell` whenever more of any file has come. Returns a way to stop. */
export const watchFiles = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
const count = (name: string, bytes: number) => {
  here.set(name, bytes);
  listeners.forEach((tell) => tell());
};

/** How much of these files is here, from 0 to 1. */
export const partOf = (names: string[]) => {
  let [all, got] = [0, 0];
  for (const name of names) {
    const { size } = files[name];
    all += size;
    got += Math.min(here.get(name) ?? 0, size);
  }
  return all ? got / all : 1;
};

/** How many bytes these files still cost whoever asks for them. */
export const sentFor = (names: string[]) =>
  names.reduce((sum, name) => sum + ((here.get(name) ?? 0) < files[name].size ? files[name].sent : 0), 0);

const download = async (name: string) => {
  const { url } = files[name];
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const moves = () => {
    clearTimeout(timer);
    timer = setTimeout(() => stop.abort(), STALL);
  };
  moves();
  try {
    const answer = await fetch(url, { signal: stop.signal });
    // A file that is gone is answered with the page itself.
    if (!answer.ok || answer.headers.get("content-type")?.startsWith("text/html")) throw new Error(`${name} did not come`);
    if (!answer.body) return await answer.arrayBuffer();
    const parts: Uint8Array[] = [];
    let bytes = 0;
    for (const reader = answer.body.getReader(); ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      moves();
      parts.push(value);
      count(name, (bytes += value.length));
    }
    if (stop.signal.aborted) throw new Error(`${name} got stuck`);
    const whole = new Uint8Array(bytes);
    let at = 0;
    for (const part of parts) {
      whole.set(part, at);
      at += part.length;
    }
    return whole.buffer;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Brings one of the files in `src/assets/play`. A lost connection is no reason to
 * fail: it tries again by itself a few times before it does.
 */
export const bring = (name: string): Promise<ArrayBuffer> => {
  const already = coming.get(name);
  if (already) return already;
  const file = insist(() => download(name));
  coming.set(name, file);
  busy += 1;
  file
    .then(
      () => count(name, files[name].size),
      () => {
        coming.delete(name);
        count(name, 0);
      }
    )
    .finally(() => {
      busy -= 1;
      goOn();
    });
  return file;
};

/** How many files are on their way. */
let busy = 0;
const later: string[] = [];
const goOn = () => {
  if (busy || !later.length) return;
  const name = later.shift()!;
  if (coming.has(name) || here.get(name)) goOn();
  else void bring(name).catch(() => {});
};
/**
 * Brings files that may be needed soon, one at a time, and only while nothing
 * else is coming: whatever someone waits for has the connection for itself.
 */
export const bringLater = (names: string[]) => {
  for (const name of names) if (!later.includes(name)) later.push(name);
  goOn();
};

/** Someone asked for less data, or has a connection on which this would take minutes. */
export const savesData = () => {
  const { connection } = navigator as { connection?: { saveData?: boolean; effectiveType?: string } };
  return Boolean(connection?.saveData || connection?.effectiveType?.endsWith("2g"));
};

/** They are in use now, so there is no need to keep a second copy. The browser does. */
export const release = (names: string[]) => names.forEach((name) => coming.delete(name));

/** The code of this page is not on the server any more: there is a newer one. */
export class OutdatedPage extends Error {}

/** Loads a part of the site's own code, as patiently as the files. */
export const loadCode = async <Module>(load: () => Promise<Module>): Promise<Module> => {
  try {
    return await insist(load);
  } catch (error) {
    throw new OutdatedPage(String(error));
  }
};
