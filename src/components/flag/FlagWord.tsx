import React from "react";
import { createPortal } from "react-dom";
import styled from "@emotion/styled";
import { color, ease, media } from "../../theme/tokens";
import { Cloth } from "./cloth";
import { HIGH, makePen, SIZE, type Pen } from "./draw";

const Word = styled.b`
  font-weight: inherit;

  ${media.hover} {
    /* The flag is the pointer now. */
    &[data-on] {
      cursor: none;
    }
  }
`;

const Spot = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  z-index: 50;
  pointer-events: none;
`;

const Flag = styled.canvas`
  position: absolute;
  left: ${-SIZE.wide / 2}px;
  top: ${-SIZE.high / 2}px;
  width: ${SIZE.wide}px;
  height: ${SIZE.high}px;
  opacity: 0;
  transform: scale(0.8);
  filter: drop-shadow(0 6px 8px ${color.shade});
  transition: opacity 0.15s ease, transform 0.25s ${ease.out};

  &[data-on] {
    opacity: 1;
    transform: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transform: none;
    transition: none;
  }
`;

const matches = (query: string) => window.matchMedia(query).matches;
/** The cloth has blown for so long before anyone sees it, in seconds. */
const BEFORE = 1.5;
/** How quickly the cloth feels that the mouse moves faster or slower, in seconds. */
const FEEL = 0.12;

interface Props {
  /** Where the picture of the flag is. */
  flag: string;
  children: React.ReactNode;
}

/** A word that turns the mouse into a flag in the wind. */
const FlagWord: React.FC<Props> = ({ flag, children }) => {
  const [on, setOn] = React.useState(false);
  const spot = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const pen = React.useRef<Pen>(null);
  const cloth = React.useRef<Cloth>(null);
  const mouse = React.useRef({ x: 0, y: 0 });

  // Ready early, so that it does not come late. A finger never sees it.
  React.useEffect(() => {
    const sheet = canvas.current;
    if (!sheet || !matches("(hover: hover) and (pointer: fine)")) return;
    const image = new Image();
    image.onload = () => (pen.current = makePen(sheet, image));
    image.src = flag;
    // The graphics card may drop it. Then the mouse stays a mouse.
    const lose = () => {
      pen.current = null;
      setOn(false);
    };
    sheet.addEventListener("webglcontextlost", lose);
    return () => {
      image.onload = null;
      sheet.removeEventListener("webglcontextlost", lose);
    };
  }, [flag]);

  React.useEffect(() => {
    if (!on) return;
    if (!cloth.current) {
      cloth.current = new Cloth();
      for (let i = 0; i < BEFORE * 30; i++) cloth.current.step(1 / 30);
    }
    const flying = cloth.current;
    pen.current?.draw(flying);
    if (matches("(prefers-reduced-motion: reduce)")) return;

    let last = performance.now();
    let before = { ...mouse.current };
    const speed = { x: 0, y: 0 };
    const tick = (now: number) => {
      const seconds = Math.min(Math.max((now - last) / 1000, 0.001), 0.05);
      last = now;
      // Moved to the right, it streams out behind; moved down, it lifts.
      const part = 1 - Math.exp(-seconds / FEEL);
      const { x, y } = mouse.current;
      speed.x += ((x - before.x) / HIGH / seconds - speed.x) * part;
      speed.y += ((before.y - y) / HIGH / seconds - speed.y) * part;
      before = { x, y };
      flying.carry(speed.x, speed.y);
      flying.step(seconds);
      pen.current?.draw(flying);
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on]);

  const follow = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || !pen.current) return;
    mouse.current = { x: event.clientX, y: event.clientY };
    if (spot.current)
      spot.current.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    setOn(true);
  };

  const shown = on ? "" : undefined;
  return (
    <>
      <Word data-on={shown} onPointerEnter={follow} onPointerMove={follow} onPointerLeave={() => setOn(false)}>
        {children}
      </Word>
      {createPortal(
        <Spot ref={spot} aria-hidden="true">
          <Flag ref={canvas} data-on={shown} />
        </Spot>,
        document.body
      )}
    </>
  );
};

export default FlagWord;
