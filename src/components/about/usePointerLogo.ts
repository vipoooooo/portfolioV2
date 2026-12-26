import React from "react";

/**
 * Which logo the mouse is, while it is over a row that has one. `spot` is moved
 * along with it directly, without drawing the page again.
 */
export const usePointerLogo = () => {
  const [logo, setLogo] = React.useState<string>();
  const spot = React.useRef<HTMLDivElement>(null);

  const follow = (next?: string) => (event: React.PointerEvent) => {
    // A finger has no pointer to change.
    if (event.pointerType === "touch") return;
    if (spot.current)
      spot.current.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    setLogo(next);
  };

  return { logo, spot, follow, leave: () => setLogo(undefined) };
};
