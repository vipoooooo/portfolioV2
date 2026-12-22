import React from "react";

/** The last section whose top is above 40% of the window, or the last one. */
export const useActiveSection = (count: number, key: string) => {
  const [active, setActive] = React.useState({ key, index: 0 });

  React.useEffect(() => {
    if (!count) return;
    const update = () => {
      const page = document.documentElement;
      const atEnd =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY > page.scrollHeight - 40;
      let index = 0;
      for (let i = 0; i < count; i++) {
        const top = document
          .getElementById(sectionId(i))
          ?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight * 0.4) index = i;
      }
      if (atEnd) index = count - 1;
      setActive((now) =>
        now.key === key && now.index === index ? now : { key, index }
      );
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [count, key]);

  return active.key === key ? active.index : 0;
};

export const sectionId = (index: number) => `section-${index}`;
