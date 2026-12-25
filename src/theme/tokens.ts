/**
 * Design tokens for the new site. The legacy site has its own MUI theme.
 * The colours themselves are in index.css: one set for the day, and one for when
 * the light is off (see night.ts). They only work in styles, not on a canvas.
 */
export const color = {
  page: "var(--page)",
  ink: "var(--ink)",
  headline: "var(--headline)",
  subhead: "var(--subhead)",
  body: "var(--body)",
  muted: "var(--muted)",
  base: "var(--base)",
  baseHover: "var(--base-hover)",
  wash: "var(--wash)",
  line: "var(--line)",
  dark: "var(--dark)",
  darkHover: "var(--dark-hover)",
  focus: "var(--focus)",
  green: "var(--green)",
  greenBright: "var(--green-bright)",
  yellow: "var(--yellow)",
  yellowInk: "var(--yellow-ink)",
  /** Lettering on the back wall of a room. */
  wall: "var(--wall)",
  /** A thin line around something that lies on the page. */
  edge: "var(--edge)",
  /** The shadow under something that floats above the page. */
  shade: "var(--shade)",
  /** Something that lies on the wash: white by day, a little lighter at night. */
  raised: "var(--raised)",
  /** The table on Play. At night its lamp makes it dark again at the edges. */
  table: "var(--table)",
  tableMark: "var(--table-mark)",
  /** What a lamp casts beside a thing. Daylight comes from all sides: nothing. */
  cast: "var(--cast)",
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

/** Phones held upright: the home page moves one card at a time there. */
export const PAGED = "(max-width: 600px) and (min-height: 560px)";

export const media = {
  paged: `@media ${PAGED}`,
  narrow: `@media (max-width: ${NARROW}px)`,
  floatPanel: `@media (max-width: ${FLOAT_PANEL}px)`,
  hover: "@media (hover: hover) and (pointer: fine)",
};

/**
 * Comes in once the opening is over, `wait` seconds after the first of them.
 * Without an opening it is simply there. See components/opening.
 */
export const late = (wait = 0) => `
  transition: opacity 0.6s ease ${wait}s, transform 0.9s ${ease.out} ${wait}s;

  html[data-opening] & {
    opacity: 0;
    transform: translateY(14px);
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** For the few things that need more than another colour when the light is off. */
export const atNight = 'html[data-light="off"] &';

/** A picture in the light of a lamp: a little less of it, and warmer. */
export const lampLight = (light: number | string) =>
  `brightness(${light}) sepia(0.1)`;

/** Pictures shine as much as by day, so at night they get less light. */
export const dimmed = (filter = lampLight(0.92)) => `
  transition: filter 0.35s ease;

  ${atNight} {
    filter: ${filter};
  }
`;

/**
 * The pool of light that a lamp throws on the back wall, as in the 3D rooms on
 * Play and in their colours. It is there when `--glow` is 1, and warms up a
 * moment after the light in the room has gone out.
 */
export const spotlit = `
  opacity: var(--glow, 0);
  transition: opacity 0.35s ease;
  background: radial-gradient(
    ellipse var(--pool, 66% 74%) at 50% 44%,
    #846f58,
    #7b6852 34%,
    #665745 60%,
    #3d352a 84%,
    rgba(32, 29, 24, 0)
  );

  ${atNight} {
    transition: opacity 0.6s ease 0.3s;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    ${atNight} {
      transition: none;
    }
  }
`;

/** The same lamp in front of a photograph: it leaves the corners dark. */
export const vignette = `radial-gradient(
  ellipse 74% 82% at 50% 44%,
  rgba(32, 29, 24, 0) 40%,
  rgba(32, 29, 24, 0.55) 78%,
  rgba(32, 29, 24, 0.86)
)`;

/** The page at night, for the browser's own bar, which cannot read the styles. */
export const NIGHT_PAGE = "#13110e";
