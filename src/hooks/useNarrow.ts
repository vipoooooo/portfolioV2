import React from "react";
import { NARROW } from "../theme/tokens";

const query = () => window.matchMedia(`(max-width: ${NARROW}px)`);

const subscribe = (onChange: () => void) => {
  const list = query();
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};

/** Whether the phone layout is showing. */
export const useNarrow = () =>
  React.useSyncExternalStore(subscribe, () => query().matches);
