import { media } from "../../theme/tokens";

/** Where a card rests: below the bar with the menu. */
const TOP = 72;
/** The bar with the menu: the first screen begins right below it. */
export const BAR = 74;
/** Free below a card: the next one shows here, and the Ask button fits. */
const BELOW = 76;
/** How far a card reaches past the words of the page, on either side. */
export const WIDER = 10;
/**
 * How small a card is that is about to come, or that has gone. The next one,
 * where it waits below, then lines up with the words of the page.
 */
export const SMALL = 0.94;

/** The height of a card with its caption, almost the whole screen. */
export const PAGE_HEIGHT = `calc(100svh - ${TOP + BELOW}px)`;

/**
 * Somewhere a swipe on a phone comes to rest. Every swipe goes one further,
 * which the browser sees to by itself: changing the stops during a swipe makes
 * Safari pull the page back.
 */
export const stop = (top = TOP) => `
  ${media.paged} {
    scroll-snap-align: start;
    scroll-snap-stop: always;
    scroll-margin-top: ${top}px;
  }
`;

/**
 * A card that has the phone's screen to itself. It grows as it comes and
 * shrinks as it goes, moved by the scroll itself. What is scaled is the
 * `[data-card]` inside it, because the browser measures the outside to know
 * where to rest. See `useCards` for browsers that cannot do this.
 */
export const page = `
  ${stop()}

  ${media.paged} {
    height: ${PAGE_HEIGHT};
    margin-inline: -${WIDER}px;
    view-timeline: --card block;

    @media (prefers-reduced-motion: no-preference) {
      [data-card] {
        animation: card-passes linear both;
        animation-timeline: --card;
      }
    }
  }
`;
