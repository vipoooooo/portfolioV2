import { useLayoutEffect } from "react";

/** Marks which site is showing, so index.css can colour the page to match. */
export const useSite = (site: "new" | "legacy") => {
  useLayoutEffect(() => {
    document.documentElement.dataset.site = site;
  }, [site]);
};
