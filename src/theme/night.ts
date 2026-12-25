import { useSyncExternalStore } from "react";

/**
 * Whether the light in the room is off, which it is unless someone has turned it
 * on. The switch beside the name changes it, and index.html restores it before
 * anything is painted.
 */
const KEPT = "light";
const listeners = new Set<() => void>();
const root = () => document.documentElement;

export const isNight = () => root().dataset.light === "off";

export const setNight = (night: boolean) => {
  if (night === isNight()) return;
  if (night) root().dataset.light = "off";
  else delete root().dataset.light;
  try {
    if (night) localStorage.removeItem(KEPT);
    else localStorage.setItem(KEPT, "on");
  } catch {
    // Without storage it simply is night again on the next visit.
  }
  for (const listen of [...listeners]) listen();
};

/** Tells about every change, until the returned function is called. */
export const onNight = (listen: () => void) => {
  listeners.add(listen);
  return () => {
    listeners.delete(listen);
  };
};

export const useNight = () => useSyncExternalStore(onNight, isNight, () => false);

/** Whether someone has turned the light on, now or on an earlier visit. */
export const wantsDay = () => {
  try {
    return localStorage.getItem(KEPT) === "on";
  } catch {
    return false;
  }
};
