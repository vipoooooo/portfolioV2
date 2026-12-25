import React from "react";

/** A press counts for browsers, a scroll does not. */
const TOUCHES = ["pointerup", "touchend", "click", "keydown"] as const;

let context: AudioContext | null = null;
let ready = false;
let taken = false;

const make = () => {
  if (!context && typeof AudioContext !== "undefined") context = new AudioContext();
  return context;
};

/** Whether something can be heard without another press. */
export const soundReady = () => ready;

/** Whether it is heard at this moment. */
export const soundRuns = () => context?.state === "running";

/** The page's sound, switched on. Only call it in a press, or when it is ready. */
export const takeSound = () => {
  const audio = make();
  if (!audio) return null;
  taken = true;
  if (audio.state !== "running") audio.resume().catch(() => {});
  return audio;
};

/** Nobody listens any more. It stays ready for the next time. */
export const restSound = () => {
  taken = false;
  context?.suspend().catch(() => {});
};

/**
 * Browsers only allow sound once someone pressed something. The first press
 * anywhere on the page gets it ready, for things that make a sound by
 * themselves later on. Until then it rests.
 */
export const listenForTouch = () => {
  const listeners = new AbortController();
  const touch = () => {
    const audio = make();
    if (!audio || ready) return;
    audio.resume().then(
      () => {
        if (ready || audio !== context) return;
        ready = true;
        listeners.abort();
        if (!taken) audio.suspend().catch(() => {});
      },
      () => {} // The next press tries again.
    );
  };
  for (const kind of TOUCHES)
    window.addEventListener(kind, touch, { signal: listeners.signal, capture: true, passive: true });
  return () => {
    listeners.abort();
    context?.close?.().catch(() => {});
    context = null;
    ready = taken = false;
  };
};

export const usePageSound = () => React.useEffect(listenForTouch, []);
