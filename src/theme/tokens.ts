/** Design tokens for the new site. The legacy site has its own MUI theme. */
export const color = {
  page: "#ffffff",
  ink: "#121212",
  headline: "#343433",
  subhead: "#8b8987",
  body: "#474645",
  muted: "#6f6d6b",
  base: "#f6f4ef",
  baseHover: "#ece8df",
  wash: "#fbfaf9",
  line: "#f1efeb",
  dark: "#171717",
  darkHover: "#333333",
  focus: "#0a6cd6",
  green: "#17803a",
  greenBright: "#30d158",
  yellow: "#ffd23f",
  yellowInk: "#3b2c00",
};

export const font = {
  display: '"Funnel Display", Inter, sans-serif',
  text: "Inter, system-ui, sans-serif",
};

export const radius = { tile: 28, tileSmall: 24, card: 20 };

export const ease = {
  out: "cubic-bezier(.19, 1, .22, 1)",
  outCubic: "cubic-bezier(.215, .61, .355, 1)",
  /** A light bounce, for small stickers only. */
  pop: "linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)",
};

/** Page widths where the layout changes. */
export const NARROW = 860;
export const FLOAT_PANEL = 1180;

export const media = {
  narrow: `@media (max-width: ${NARROW}px)`,
  floatPanel: `@media (max-width: ${FLOAT_PANEL}px)`,
  hover: "@media (hover: hover) and (pointer: fine)",
};
