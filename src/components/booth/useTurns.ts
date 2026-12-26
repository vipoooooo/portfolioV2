import React from "react";

/** So long one line stands on the sign, in milliseconds. */
export const TURN = 2600;

/** Shows a few lines one after the other, over and over. */
export const useTurns = (lines: string[]) => {
  const all = lines.join("\n");
  const [now, setNow] = React.useState({ all, i: 0 });
  // Something else is said: that begins with its first line, at once.
  if (now.all !== all) setNow({ all, i: 0 });
  const many = lines.length > 1;
  React.useEffect(() => {
    if (!many) return;
    const timer = setInterval(() => setNow((was) => ({ ...was, i: was.i + 1 })), TURN);
    return () => clearInterval(timer);
  }, [all, many]);
  return lines[(now.all === all ? now.i : 0) % lines.length];
};
