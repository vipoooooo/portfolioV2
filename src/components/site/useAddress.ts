import React from "react";
import { SITE_TITLE, titleOf } from "../../hooks/usePageTitle";
import { isHome, partAt, partIds, parts } from "./parts";
import { sectionInView } from "./useActiveSection";

/** The scrolling has ended when nothing moved for so many milliseconds. */
const REST = 350;

/**
 * On the home page the address and the title follow the part on screen, so a
 * copied link or a reload leads back to it. The router is left out of it: for
 * the router nothing happened.
 */
export const useAddress = (on: boolean) => {
  React.useEffect(() => {
    if (!on) return;
    let timer = 0;
    const settle = () => {
      const now = window.location.pathname;
      const index = sectionInView(partIds);
      if (!isHome(now) || partAt(now) === index) return;
      const { path, label } = parts[index];
      window.history.replaceState(window.history.state, "", path);
      document.title = index ? titleOf(label) : SITE_TITLE;
    };
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, REST);
    };
    window.addEventListener("scroll", wait, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", wait);
    };
  }, [on]);
};
