import React from "react";
import { createPortal } from "react-dom";
import styled from "@emotion/styled";
import { color, ease, media } from "../../theme/tokens";
import { CLOTH, drawFlag, ROOM, SIZE } from "./wave";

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

/** Grows out of the hand that holds it: the lower end of the pole. */
const Flag = styled.canvas`
  position: absolute;
  left: ${-ROOM}px;
  bottom: 0;
  width: ${SIZE.wide}px;
  height: ${SIZE.high}px;
  opacity: 0;
  transform: scale(0.8);
  transform-origin: ${ROOM}px 100%;
  filter: drop-shadow(0 2px 5px ${color.shade});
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

/** The picture in the size it is shown in, so that every strip of it is only copied. */
const weave = (picture: HTMLImageElement, dots: number) => {
  const cloth = document.createElement("canvas");
  cloth.width = Math.round(CLOTH.wide * dots);
  cloth.height = Math.round(CLOTH.high * dots);
  cloth.getContext("2d")?.drawImage(picture, 0, 0, cloth.width, cloth.height);
  return cloth;
};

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
  const picture = React.useRef<HTMLImageElement>(null);
  /** The wind blows the other way (-1) where the flag would not fit on the screen. */
  const wind = React.useRef(1);

  // Loaded early, so that it does not come late. A finger never sees it.
  React.useEffect(() => {
    if (!matches("(hover: hover) and (pointer: fine)")) return;
    const image = new Image();
    image.onload = () => (picture.current = image);
    image.src = flag;
    return () => {
      image.onload = null;
    };
  }, [flag]);

  React.useEffect(() => {
    const pen = canvas.current?.getContext("2d");
    if (!on || !pen || !picture.current) return;
    const dots = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    pen.canvas.width = Math.round(SIZE.wide * dots);
    pen.canvas.height = Math.round(SIZE.high * dots);
    const cloth = weave(picture.current, dots);
    const still = matches("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const draw = (now: number) => {
      drawFlag(pen, cloth, dots, still ? 0 : now / 1000);
      if (!still) frame = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [on]);

  const follow = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || !picture.current) return;
    if (!on) {
      const { right } = event.currentTarget.getBoundingClientRect();
      wind.current = right + SIZE.wide > document.documentElement.clientWidth ? -1 : 1;
    }
    // Close to the top of the window the hand is higher up the pole.
    const low = Math.max(event.clientY, SIZE.high);
    if (spot.current)
      spot.current.style.transform = `translate(${event.clientX}px, ${low}px) scaleX(${wind.current})`;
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
