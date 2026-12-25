import React from "react";
import styled from "@emotion/styled";
import { records } from "../../data/records.data";
import { ease, font, media } from "../../theme/tokens";
import { rowFor } from "./rowSize";
import { controls, useSession } from "./session";

/**
 * Lies over the picture, which draws the darkness and the covers itself. It is
 * dark by day as well, so its colours do not change at night.
 */
const Room = styled.div`
  position: absolute;
  inset: 0;
  color: #ffffff;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.16s ease, visibility 0s 0.16s;

  &[data-open] {
    opacity: 1;
    visibility: visible;
    transition: opacity 0.3s ease 0.3s, visibility 0s;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &[data-open] {
      transition: none;
    }
  }
`;

/** Scrolls like anything else on the page. The covers follow it. */
const Track = styled.ul`
  position: absolute;
  inset: 0;
  display: flex;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow: auto hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  cursor: grab;

  &::-webkit-scrollbar {
    display: none;
  }

  &[data-held] {
    scroll-snap-type: none;
    cursor: grabbing;
  }

  li {
    flex: none;
    scroll-snap-align: center;
    scroll-snap-stop: always;
  }

  button {
    display: block;
    margin: 0 auto;
    border-radius: 4px;
    cursor: inherit;
    -webkit-tap-highlight-color: transparent;
  }

  &:not([data-held]) button {
    cursor: pointer;
  }

  button:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 6px;
  }
`;

const Words = styled.div`
  position: absolute;
  inset: auto 20px auto;
  display: grid;
  justify-items: center;
  text-align: center;
  pointer-events: none;

  p {
    max-width: 100%;
    font: 400 15px/22px ${font.text};
    color: rgba(255, 255, 255, 0.66);
  }

  b {
    display: block;
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.2px;
    /* Khmer letters reach further down. */
    line-height: 32px;
    color: #ffffff;
  }

  @media (prefers-reduced-motion: no-preference) {
    p {
      animation: record-name 0.28s ${ease.out};
    }
  }

  @keyframes record-name {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
  }

  button {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    margin-top: 14px;
    padding: 0 20px 0 16px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    background: #ffffff;
    color: #121212;
    pointer-events: auto;
    transition: background-color 0.2s ease;
  }

  ${media.hover} {
    button:hover {
      background: #ece8df;
    }
  }

  button:focus-visible {
    outline: 2px solid #ffffff;
    outline-offset: 3px;
  }
`;

const Close = styled.button`
  position: absolute;
  top: 16px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  transition: background-color 0.2s ease;

  ${media.hover} {
    &:hover {
      background: rgba(255, 255, 255, 0.22);
    }
  }

  &:focus-visible {
    outline: 2px solid #ffffff;
    outline-offset: 2px;
  }
`;

/** A mouse may stray this far, in pixels, before it drags. */
const STRAY = 5;
/** A flick carries on for this long, in milliseconds. */
const FLICK = 160;
/** Longer than any browser takes to scroll one place on. */
const SETTLE = 600;

/** All the records side by side in the dark, to swipe through. */
const Browse: React.FC = () => {
  const { status } = useSession();
  const { browsing } = status;
  const open = browsing !== null;
  const roomRef = React.useRef<HTMLDivElement | null>(null);
  const trackRef = React.useRef<HTMLUListElement | null>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const [current, setCurrent] = React.useState(0);
  const row = rowFor(size.width, size.height);

  React.useLayoutEffect(() => {
    const room = roomRef.current;
    if (!room) return;
    const measure = () => setSize({ width: room.clientWidth, height: room.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(room);
    return () => observer.disconnect();
  }, []);

  const buttonAt = (i: number) => trackRef.current?.querySelectorAll("button")[i];
  const goTo = (i: number) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trackRef.current?.scrollTo({ left: i * row.step, behavior: still ? "instant" : "smooth" });
  };

  // It opens at the record that was asked for, and gives the focus back later.
  const [shown, setShown] = React.useState<number | null>(null);
  if (shown !== browsing) {
    setShown(browsing);
    if (browsing !== null) setCurrent(browsing);
  }
  const before = React.useRef<Element | null>(null);
  React.useLayoutEffect(() => {
    const now = document.activeElement;
    if (browsing !== null) {
      before.current = now;
      buttonAt(browsing)?.focus({ preventScroll: true });
    } else {
      const lost = now === document.body || roomRef.current?.contains(now);
      if (lost && before.current instanceof HTMLElement) before.current.focus({ preventScroll: true });
      before.current = null;
    }
  }, [browsing]);
  // The same record stays in the middle when the picture changes its size.
  const place = React.useRef(0);
  React.useLayoutEffect(() => {
    if (browsing !== null) place.current = browsing;
  }, [browsing]);
  React.useLayoutEffect(() => {
    if (open && trackRef.current) trackRef.current.scrollLeft = place.current * row.step;
  }, [open, row.step]);

  const follow = () => {
    if (!open || !trackRef.current) return;
    const now = trackRef.current.scrollLeft / row.step;
    controls.look(now);
    place.current = Math.min(Math.max(Math.round(now), 0), records.length - 1);
    setCurrent(place.current);
  };

  // A finger scrolls by itself; a mouse has to be told.
  const drag = React.useRef({ x: 0, left: 0, time: 0, speed: 0, on: false, moved: false });
  const settle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(settle.current), []);
  const take = (event: React.PointerEvent<HTMLUListElement>) => {
    const { current: held } = drag;
    held.moved = false;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    clearTimeout(settle.current);
    Object.assign(held, {
      x: event.clientX, left: event.currentTarget.scrollLeft, time: event.timeStamp, speed: 0, on: true,
    });
  };
  const move = (event: React.PointerEvent<HTMLUListElement>) => {
    const { current: held } = drag;
    if (!held.on) return;
    const track = event.currentTarget;
    if (!held.moved) {
      if (Math.abs(event.clientX - held.x) < STRAY) return;
      held.moved = true;
      track.setPointerCapture(event.pointerId);
      track.dataset.held = "";
    }
    const before = track.scrollLeft;
    track.scrollLeft = held.left - (event.clientX - held.x);
    const passed = Math.max(event.timeStamp - held.time, 1);
    held.speed = held.speed * 0.5 + ((track.scrollLeft - before) / passed) * 0.5;
    held.time = event.timeStamp;
  };
  const letGo = (event: React.PointerEvent<HTMLUListElement>) => {
    const { current: held } = drag;
    if (!held.on) return;
    held.on = false;
    if (!held.moved) return;
    const track = event.currentTarget;
    const flick = event.timeStamp - held.time < 80 ? held.speed * FLICK : 0;
    const to = Math.round((track.scrollLeft + flick) / row.step);
    goTo(Math.min(Math.max(to, 0), records.length - 1));
    // Snapping at once would jump there.
    settle.current = setTimeout(() => delete track.dataset.held, SETTLE);
  };

  const press = (event: React.MouseEvent<HTMLUListElement>) => {
    // The end of a drag is not a click.
    if (drag.current.moved) {
      drag.current.moved = false;
      return;
    }
    const button = (event.target as Element).closest("button");
    const i = button ? Number(button.dataset.record) : null;
    if (i === null) controls.leaveRow();
    else if (i === current) controls.leaveRow(i);
    else goTo(i);
  };
  const keys = (event: React.KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === "Escape") controls.leaveRow();
    else if (by) {
      const to = Math.min(Math.max(current + by, 0), records.length - 1);
      goTo(to);
      buttonAt(to)?.focus({ preventScroll: true });
    } else return;
    event.preventDefault();
  };

  const info = records[current];
  const playing = status.on && status.record === current;
  const gap = Math.max((size.width - row.step) / 2, 0);

  return (
    <Room
      ref={roomRef}
      role="dialog"
      aria-label="All the records"
      data-open={open ? "" : undefined}
      inert={!open}
      onKeyDown={keys}
    >
      <Track
        ref={trackRef}
        tabIndex={-1}
        onScroll={follow}
        onPointerDown={take}
        onPointerMove={move}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onClick={press}
      >
        {records.map(({ id, title, artist }, i) => (
          <li
            key={id}
            style={{
              width: row.step,
              paddingTop: row.middle - row.size / 2,
              marginLeft: i ? 0 : gap,
              marginRight: i === records.length - 1 ? gap : 0,
            }}
          >
            <button
              type="button"
              data-record={i}
              aria-label={`${i === current ? "Play" : "Show"} ${title}, ${artist}`}
              style={{ width: row.size, height: row.size }}
            />
          </li>
        ))}
      </Track>
      <Words style={{ top: row.middle + row.size / 2 + 22 }}>
        <p key={info.id} aria-live="polite">
          <b>{info.title}</b>
          {info.artist}
        </p>
        <button type="button" onClick={() => controls.leaveRow(current)}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={playing ? "M2 7h2.6v7H2zM6.7 2h2.6v12H6.7zM11.4 5H14v9h-2.6z" : "M4 1.8v12.4L14 8z"} />
          </svg>
          {playing ? "Playing now" : "Play"}
        </button>
      </Words>
      <Close type="button" aria-label="Close" onClick={() => controls.leaveRow()}>
        <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M2 2l10 10M12 2L2 12" />
        </svg>
      </Close>
    </Room>
  );
};

export default Browse;
