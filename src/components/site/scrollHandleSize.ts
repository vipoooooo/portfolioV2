/** Space between the handle and the top and bottom of the window. */
const EDGE = 4;
const SHORTEST = 40;

/** Where the handle goes, in pixels. Nothing when the page does not scroll. */
export const handleAt = (scroll: number, view: number, page: number) => {
  const reach = page - view;
  if (reach <= 1) return null;
  const track = view - 2 * EDGE;
  const length = Math.max((track * view) / page, SHORTEST);
  const share = Math.min(Math.max(scroll / reach, 0), 1);
  return {
    top: EDGE + share * (track - length),
    length,
    /** How far the page goes for each pixel the handle moves. */
    ratio: reach / (track - length),
  };
};
