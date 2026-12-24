import React from "react";
import styled from "@emotion/styled";
import { color, font, radius } from "../../theme/tokens";
import { BalanceContext, useBalance } from "./balance";
import { leftItems, rightItems, type DeskItem } from "./deskItems";
import { restingPiece, stepPiece, type Piece } from "./spring";

/** The table is drawn at these sizes, then scaled to fit the page. */
const WIDE = { width: 940, height: 560 };
const TALL = { width: 440, height: 1080 };
/** Only phones: any wider and the tall table would fill several screens. */
const TALL_BELOW = 460;
/** A press may stray this far, in pixels, before it is a drag. */
const STRAY = 6;
/** How hard a pressed piece hops. */
const HOP = 3;

const Table = styled.div`
  position: relative;
  height: ${WIDE.height}px;
  margin: 8px 0 24px;
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.wash};
`;

const Inner = styled.div`
  position: absolute;
  left: 50%;
  top: 14px;
  width: ${WIDE.width}px;
  height: 540px;
  transform-origin: 0 0;
`;

const Side = styled.div`
  position: absolute;
  top: 0;
  left: 20px;
  width: 430px;
  height: 540px;

  &[data-side="right"] {
    left: auto;
    right: 10px;
  }

  [data-tall] > & {
    left: 5px;
  }

  [data-tall] > &[data-side="right"] {
    right: auto;
    left: 5px;
    top: 520px;
  }
`;

const Item = styled.div`
  position: absolute;
  user-select: none;
  -webkit-user-select: none;

  &[data-piece] {
    cursor: grab;
    touch-action: none;
  }

  &:has([data-press]) {
    cursor: pointer;
  }

  &[data-piece][data-held] {
    z-index: 9;
    cursor: grabbing;
  }

  &:not([data-piece]) {
    pointer-events: none;
  }

  .dot {
    border-radius: 50%;
  }

  .sq {
    display: grid;
    place-items: center;
    border-radius: 20px;
    background: ${color.base};
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    padding: 0 18px;
    position: relative;
    border-radius: 40px;
    font: 600 17px/1 ${font.text};
    letter-spacing: -0.3px;
    white-space: nowrap;
  }

  .ring {
    position: relative;
    width: 218px;
    height: 236px;
    padding: 22px;
    border-radius: 34px;
    text-align: center;
    background: #101211;
    color: #ffffff;
  }

  .ring .cap,
  .ring small,
  .ring b {
    position: absolute;
    left: 0;
    right: 0;
  }

  .ring .cap {
    top: 92px;
    font: 600 32px/36px ${font.text};
    letter-spacing: -1.2px;
  }

  .ring small {
    top: 128px;
    font: 500 13px/18px ${font.text};
    color: #8e9490;
  }

  .ring b {
    bottom: 20px;
    font: 600 14px/20px ${font.text};
    color: ${color.greenBright};
  }

  .tick {
    position: relative;
    width: 236px;
    padding: 18px;
    border-radius: 22px;
    background: #17111c;
    color: #ffffff;
  }

  .tick .t {
    display: flex;
    gap: 6px;
    margin-bottom: 12px;
  }

  .tick .tag {
    padding: 0 9px;
    border-radius: 12px;
    font: 600 12px/22px ${font.text};
  }

  .tick h3 {
    margin-bottom: 4px;
    font: 600 16px/21px ${font.text};
  }

  .tick p {
    margin-bottom: 14px;
    font: 400 13px/18px ${font.text};
    color: #9c92a5;
  }

  .tick .file {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 10px;
    font: 500 13px/18px ${font.text};
    background: #2a2131;
  }

  .tick .file span {
    margin-left: auto;
    color: #8f8499;
  }
`;

const place = (element: HTMLElement, piece: Piece, rotate: number) => {
  // Leans into the direction it is moving.
  const lean = Math.max(-16, Math.min(16, piece.vx * 0.012));
  element.style.transform = `translate3d(${piece.x}px, ${piece.y}px, 0) rotate(${rotate + lean}deg) scale(${piece.scale})`;
};

/** Scales the table to the page, and stacks its two sides when narrow. */
const fitTable = (table: HTMLElement, inner: HTMLElement) => {
  const tall = table.clientWidth < TALL_BELOW;
  const size = tall ? TALL : WIDE;
  const scale = table.clientWidth / size.width || 1;
  inner.toggleAttribute("data-tall", tall);
  inner.style.width = `${size.width}px`;
  inner.style.transform = `scale(${scale}) translateX(-50%)`;
  table.style.height = `${size.height * scale}px`;
  return scale;
};

/** Lets every piece be pressed, picked up, thrown and sprung back. */
const startDesk = (table: HTMLElement, inner: HTMLElement) => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let scale = fitTable(table, inner);
  const observer = new ResizeObserver(() => {
    scale = fitTable(table, inner);
  });
  observer.observe(table);

  const pieces = [...inner.querySelectorAll<HTMLElement>("[data-piece]")].map(
    (element) => ({
      element,
      rotate: Number(element.dataset.rotate),
      state: restingPiece(),
    })
  );

  let frame = 0;
  let lastTime = 0;
  const tick = (time: number) => {
    const seconds = (time - lastTime) / 1000 || 0.016;
    lastTime = time;
    let moving = false;
    for (const { element, rotate, state } of pieces) {
      if (stepPiece(state, seconds)) moving = true;
      place(element, state, rotate);
    }
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (still || frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const listeners = new AbortController();
  for (const { element, rotate, state } of pieces) {
    const on = (
      type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
      handler: (event: PointerEvent) => void
    ) =>
      element.addEventListener(type, handler, { signal: listeners.signal });
    let x = 0;
    let y = 0;
    let time = 0;
    let from = { x: 0, y: 0 };
    let dragged = false;
    const remember = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      time = event.timeStamp;
    };

    on("pointerdown", (event) => {
      Object.assign(state, { held: true, wait: 0, vx: 0, vy: 0 });
      remember(event);
      from = { x, y };
      dragged = false;
      element.setPointerCapture(event.pointerId);
      element.dataset.held = "";
      wake();
    });
    on("pointermove", (event) => {
      if (!state.held) return;
      dragged ||=
        Math.hypot(event.clientX - from.x, event.clientY - from.y) > STRAY;
      const dx = (event.clientX - x) / scale;
      const dy = (event.clientY - y) / scale;
      const seconds = Math.max(event.timeStamp - time, 1) / 1000;
      state.x += dx;
      state.y += dy;
      if (still) {
        place(element, state, rotate);
      } else {
        state.vx = state.vx * 0.6 + (dx / seconds) * 0.4;
        state.vy = state.vy * 0.6 + (dy / seconds) * 0.4;
      }
      remember(event);
    });
    const drop = () => {
      state.held = false;
      delete element.dataset.held;
      if (still) {
        Object.assign(state, restingPiece());
        place(element, state, rotate);
      }
      wake();
    };
    on("pointerup", (event) => {
      const pressed = state.held && !dragged && event.button === 0;
      drop();
      if (!pressed) return;
      if (!still) state.vScale = HOP;
      element.querySelector<HTMLElement>("[data-press]")?.click();
    });
    on("pointercancel", drop);
  }

  // Everything lands on the table from the middle.
  if (!still) {
    for (const { element, rotate, state } of pieces) {
      state.x = element.closest('[data-side="right"]') ? -190 : 190;
      state.y = 60;
      state.scale = 0;
      state.wait = Math.random() * 0.25;
      place(element, state, rotate);
    }
    wake();
  }

  return () => {
    observer.disconnect();
    listeners.abort();
    cancelAnimationFrame(frame);
  };
};

const renderItem = (item: DeskItem, index: number) => (
  <Item
    key={index}
    data-piece={item.still ? undefined : ""}
    data-rotate={item.rotate}
    style={{
      left: item.left,
      top: item.top,
      transform: `rotate(${item.rotate}deg)`,
    }}
  >
    {item.content}
  </Item>
);

const Desk: React.FC = () => {
  const tableRef = React.useRef<HTMLDivElement | null>(null);
  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const balance = useBalance();

  React.useLayoutEffect(() => {
    if (!tableRef.current || !innerRef.current) return;
    return startDesk(tableRef.current, innerRef.current);
  }, []);

  return (
    <Table
      ref={tableRef}
      role="group"
      aria-label="Loose pieces of my projects, to press or drag around"
    >
      <BalanceContext value={balance}>
        <Inner ref={innerRef}>
          <Side data-side="left">{leftItems.map(renderItem)}</Side>
          <Side data-side="right">{rightItems.map(renderItem)}</Side>
        </Inner>
      </BalanceContext>
    </Table>
  );
};

export default Desk;
