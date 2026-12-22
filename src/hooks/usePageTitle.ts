import { useEffect } from "react";

const SITE_TITLE = "Viphou Chhun | Product Designer";

/** Sets the browser tab title; call without a title on the home page. */
export const usePageTitle = (title?: string) => {
  useEffect(() => {
    document.title = title ? `${title} | Viphou Chhun` : SITE_TITLE;
  }, [title]);
};
