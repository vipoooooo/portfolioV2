import React from "react";

/** The last of these whose top is above 40% of the window. */
export const sectionInView = (ids: readonly string[]) => {
  const atEnd =
    window.scrollY > 0 &&
    window.innerHeight + window.scrollY >
      document.documentElement.scrollHeight - 40;
  if (atEnd) return ids.length - 1;
  let index = 0;
  ids.forEach((id, i) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top < window.innerHeight * 0.4) index = i;
  });
  return index;
};

/** The first screen comes before all of them. */
const isOnOpening = () => {
  const end = document.querySelector("[data-intro]")?.getBoundingClientRect().bottom;
  return end !== undefined && end > window.innerHeight * 0.4;
};

/**
 * Follows the scrolling. Until someone scrolls, it is `first`; and -1 before
 * the first of them.
 */
export const useActiveSection = (
  ids: readonly string[],
  key: string,
  first = 0
) => {
  const [active, setActive] = React.useState({ key, index: first });

  React.useEffect(() => {
    if (!ids.length) return;
    const update = () => {
      const index = isOnOpening() ? -1 : sectionInView(ids);
      setActive((now) =>
        now.key === key && now.index === index ? now : { key, index }
      );
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [ids, key]);

  return active.key === key ? active.index : first;
};

export const sectionId = (index: number) => `section-${index}`;
