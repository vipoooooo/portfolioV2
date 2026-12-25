import React from "react";
import {
  useLocation,
  useNavigationType,
  type Location,
} from "react-router-dom";
import { getProject } from "../../data/portfolio.data";
import { goesBackHome, isHome, isPart, partAt, partIds, parts, topOf } from "../site/parts";
import { passCards } from "../site/passCards";
import { sectionInView } from "../site/useActiveSection";
import { pickFlight, scrollTarget, type Flight } from "./geometry";
import { makeGhost } from "./ghost";
import { measureStart, type FlightStart } from "./measure";
import { runFlight } from "./runFlight";

interface TransitionOutletProps {
  /** Renders the page for a location, including `<main id="main">`. */
  children: (location: Location) => React.ReactNode;
}

interface Pending {
  flight: Flight;
  from: FlightStart | null;
  ghost: HTMLElement | null;
  fadeRail: boolean;
  /** Where the page was before, if it goes back there. */
  saved: number | undefined;
  /** One thing on the page to scroll on to, or the part that it starts at. */
  hash: string;
}

const isStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The piece that something is in, or the thing itself. */
const pieceOf = (id: string) => {
  const thing = document.getElementById(id);
  return thing?.closest("[data-card]") ?? thing;
};

/** Goes on to one thing on the page, in the middle of the window. */
const showPart = (id: string) => {
  passCards();
  pieceOf(id)?.scrollIntoView({
    behavior: isStill() ? "instant" : "smooth",
    block: "center",
  });
};

/** Where the home page was left for a project, whichever part that was in. */
const LEFT = "left";

/** Where the home page was when it was left or reloaded. */
const KEPT = "home-scroll";
const keepPlace = () => {
  try {
    sessionStorage.setItem(KEPT, String(window.scrollY));
  } catch {
    // Then a reload starts at the top of its part.
  }
};
const readPlace = () => {
  try {
    return Number(sessionStorage.getItem(KEPT)) || undefined;
  } catch {
    return undefined;
  }
};

const getMain = () => document.getElementById("main");
const isProject = (path: string) =>
  Boolean(getProject(path.split("/project/")[1]));

/**
 * Keeps the old page until it has been measured, then swaps in the new one and
 * animates between them.
 */
const TransitionOutlet: React.FC<TransitionOutletProps> = ({ children }) => {
  const location = useLocation();
  const action = useNavigationType();
  const [shown, setShown] = React.useState(location);
  const running = React.useRef<{ end: () => void } | null>(null);
  const pending = React.useRef<Pending | null>(null);
  const scrolls = React.useRef(new Map<string, number>());

  React.useLayoutEffect(() => {
    if (location === shown) return;
    const main = getMain();
    const wasHome = isHome(shown.pathname);
    scrolls.current.set(shown.key, window.scrollY);
    if (
      !main ||
      location.pathname === shown.pathname ||
      (wasHome && isHome(location.pathname))
    ) {
      // The same page: it only scrolls.
      setShown(location);
      const goesBack = action === "POP";
      passCards();
      if (location.hash && !goesBack && !isPart(location.hash)) showPart(location.hash.slice(1));
      else
        window.scrollTo({
          top:
            (goesBack ? scrolls.current.get(location.key) : undefined) ??
            topOf(location.pathname, location.hash),
          behavior: goesBack || isStill() ? "instant" : "smooth",
        });
      if (wasHome)
        document
          .getElementById(parts[partAt(location.pathname)]?.id)
          ?.focus({ preventScroll: true });
      return;
    }

    if (wasHome && sectionInView(partIds) === 0)
      scrolls.current.set("/", window.scrollY);
    if (wasHome) scrolls.current.set(LEFT, window.scrollY);
    const saved = scrolls.current.get(action === "POP" ? location.key : "/");
    const returns = action !== "POP" && goesBackHome(location.state);

    const still = isStill();
    const flight = pickFlight(shown.pathname, location.pathname);
    // Measured before the last move ends, so a reversed one carries on.
    const from = still ? null : measureStart(main, flight);
    running.current?.end();
    running.current = null;
    pending.current?.ghost?.remove();
    pending.current = {
      flight,
      from,
      ghost: still ? null : makeGhost(main, flight, Boolean(from)),
      fadeRail: isProject(shown.pathname) || isProject(location.pathname),
      saved: returns ? scrolls.current.get(LEFT) : scrollTarget(action, location.pathname, saved),
      hash: action === "POP" ? "" : location.hash,
    };
    setShown(location);
  }, [location, shown, action]);

  React.useLayoutEffect(() => {
    const change = pending.current;
    const main = getMain();
    if (!change || !main) return;
    pending.current = null;
    passCards();
    window.scrollTo({
      top: change.saved ?? topOf(shown.pathname, change.hash),
      behavior: "instant",
    });
    if (change.ghost) {
      running.current = runFlight({
        ghost: change.ghost,
        main,
        box: change.flight
          ? main.querySelector<HTMLElement>(
              `[data-flight-box="${change.flight.id}"]`
            )
          : null,
        from: change.from,
        fadeRail: change.fadeRail,
      });
    }
    main.focus({ preventScroll: true });
    // A link to one thing on a page goes on to that.
    if (change.hash && !isPart(change.hash)) showPart(change.hash.slice(1));
  }, [shown]);

  // A link from outside to Play or About starts there.
  const first = React.useRef(location);
  React.useLayoutEffect(() => {
    const { pathname, hash } = first.current;
    const [visit] = performance.getEntriesByType?.("navigation") ?? [];
    const type = (visit as PerformanceNavigationTiming | undefined)?.type;
    if (partAt(pathname) < 1 && !(isHome(pathname) && hash)) return;
    // Browsers do not always find the place again on a page this long.
    const place =
      type === "reload" || type === "back_forward" ? readPlace() : undefined;
    let gone = false;
    const go = () => {
      passCards();
      const target =
        place === undefined &&
        hash &&
        !isPart(hash) &&
        pieceOf(hash.slice(1));
      if (target) target.scrollIntoView({ behavior: "instant", block: "center" });
      else
        window.scrollTo({
          top: place ?? topOf(pathname, hash),
          behavior: "instant",
        });
      return window.scrollY;
    };
    const at = go();
    // The typefaces change the height of what is above, unless someone has
    // scrolled in the meantime.
    document.fonts?.ready.then(() => {
      if (!gone && Math.abs(window.scrollY - at) < 2) go();
    });
    return () => {
      gone = true;
    };
  }, []);

  React.useEffect(() => {
    // The outlet restores scroll itself, except when the page is reloaded.
    const setRestoration = (value: ScrollRestoration) => () => {
      window.history.scrollRestoration = value;
    };
    const manual = setRestoration("manual");
    const auto = setRestoration("auto");
    manual();
    window.addEventListener("pagehide", auto);
    window.addEventListener("pagehide", keepPlace);
    window.addEventListener("pageshow", manual);
    return () => {
      auto();
      window.removeEventListener("pagehide", auto);
      window.removeEventListener("pagehide", keepPlace);
      window.removeEventListener("pageshow", manual);
      running.current?.end();
    };
  }, []);

  return children(shown);
};

export default TransitionOutlet;
