import { useEffect } from "react";

export const SITE_TITLE = "Viphou Chhun | Product Designer";
export const titleOf = (page: string) => `${page} | Viphou Chhun`;

/** Sets the browser tab title; call without a title on the home page. */
export const usePageTitle = (title?: string) => {
  useEffect(() => {
    document.title = title ? titleOf(title) : SITE_TITLE;
  }, [title]);
};
