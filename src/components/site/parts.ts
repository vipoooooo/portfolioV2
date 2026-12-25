/**
 * The home page is one long page with three parts. Each keeps an address of
 * its own, so that a tab or a shared link goes straight to it.
 */
export const parts = [
  { id: "work", path: "/", label: "Work" },
  { id: "play", path: "/play", label: "Play" },
  { id: "about", path: "/about", label: "About" },
] as const;

export const partIds: readonly string[] = parts.map(({ id }) => id);

/** Which part an address stands for, or -1 for the pages beside the home page. */
export const partAt = (path: string) =>
  parts.findIndex((part) => part.path === (path.replace(/\/+$/, "") || "/"));

export const isHome = (path: string) => partAt(path) >= 0;

/** What a link carries that goes back to where the home page was left. */
export const BACK = { back: true } as const;
export const goesBackHome = (state: unknown) =>
  (state as Partial<typeof BACK> | null)?.back === true;

/** Whether a link goes to a whole part, and not to one thing in it. */
export const isPart = (hash: string) => partIds.includes(hash.slice(1));

/**
 * How far the page is scrolled when a part is at the top of the window. The
 * home page itself begins with the opening, above the work: that is at `#work`.
 */
export const topOf = (path: string, hash = "") => {
  const index = partAt(path);
  const id = isPart(hash) ? hash.slice(1) : index > 0 && parts[index].id;
  const element = index >= 0 && id && document.getElementById(id);
  if (!element) return 0;
  const room = parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
  return Math.max(
    element.getBoundingClientRect().top + window.scrollY - room,
    0
  );
};
