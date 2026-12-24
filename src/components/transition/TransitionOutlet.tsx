import React from "react";
import {
  useLocation,
  useNavigationType,
  type Location,
} from "react-router-dom";
import { getProject } from "../../data/portfolio.data";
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
  scrollTo: number;
  /** The id of the part of the page to scroll on to. */
  part: string;
}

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
    if (location.pathname === shown.pathname || !main) {
      setShown(location);
      if (action !== "POP") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    scrolls.current.set(shown.key, window.scrollY);
    if (shown.pathname === "/") scrolls.current.set("/", window.scrollY);
    const saved = scrolls.current.get(action === "POP" ? location.key : "/");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      scrollTo: scrollTarget(action, location.pathname, saved),
      part: action === "POP" ? "" : location.hash.slice(1),
    };
    setShown(location);
  }, [location, shown, action]);

  React.useLayoutEffect(() => {
    const change = pending.current;
    const main = getMain();
    if (!change || !main) return;
    pending.current = null;
    window.scrollTo({ top: change.scrollTo, behavior: "instant" });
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
    // A link to one part of a page goes on to that part.
    if (change.part) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(change.part)?.scrollIntoView({
        behavior: still ? "instant" : "smooth",
        block: "center",
      });
    }
  }, [shown]);

  React.useEffect(() => {
    // The outlet restores scroll itself, except when the page is reloaded.
    const setRestoration = (value: ScrollRestoration) => () => {
      window.history.scrollRestoration = value;
    };
    const manual = setRestoration("manual");
    const auto = setRestoration("auto");
    manual();
    window.addEventListener("pagehide", auto);
    window.addEventListener("pageshow", manual);
    return () => {
      auto();
      window.removeEventListener("pagehide", auto);
      window.removeEventListener("pageshow", manual);
      running.current?.end();
    };
  }, []);

  return children(shown);
};

export default TransitionOutlet;
