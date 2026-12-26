import React from "react";
import styled from "@emotion/styled";
import { isNight, setNight, useNight } from "../../theme/night";
import { color, font } from "../../theme/tokens";
import { offerLever, PICTURE } from "./lever";
import { makeClick } from "./sound";
import { makeToggle, type Toggle } from "./toggle";

/**
 * The strip has photographs of the switch from up to down, by day on the left
 * and at night on the right: see tools/light-switch. It rests in the second and
 * the last but one.
 */
const FRAMES = 13;
/** Finger movement from one side to the other, in pixels. */
const TRAVEL = 26;
/** Less than this is a tap. */
const TAP = 4;

const placeOf = (at: number) => {
  const frame = Math.round(1 + at * (FRAMES - 3));
  return `${(Math.min(Math.max(frame, 0), FRAMES - 1) / (FRAMES - 1)) * 100}%`;
};

/**
 * The name and the switch behind it are one button. It is as tall as a finger
 * needs, but takes no more height than the name.
 */
const Reach = styled.button`
  display: flex;
  align-items: center;
  flex: none;
  height: 44px;
  margin: -10px 0;
  border-radius: 14px;
  font: 500 21px/24px ${font.display};
  letter-spacing: -0.5px;
  color: ${color.ink};
  touch-action: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  html[data-opening] & {
    pointer-events: none;
  }
`;

/**
 * The round base is 11 pixels: as tall as the u of "Viphou" beside it, and on
 * the same line. The lever reaches as high as the h, or as deep as the p.
 */
const Picture = styled.span`
  position: relative;
  top: 2px;
  width: 44px;
  height: 44px;
  margin: 0 8px 0 -10px;
  pointer-events: none;
`;

const Light = styled.span`
  position: absolute;
  inset: 0;
  background: url(${PICTURE}) 0 0 / 200% ${FRAMES * 100}%;
  background-position-y: inherit;

  & + & {
    background-position-x: 100%;
    opacity: 0;
    transition: opacity 0.35s ease;
    will-change: opacity;
  }

  &[data-on] {
    opacity: 1;
  }
`;

interface Props {
  /** The name. It works the switch, too. */
  children: string;
}

/** The name with the light switch beside it: up is day, down is night. */
const LightSwitch: React.FC<Props> = ({ children }) => {
  const night = useNight();
  const pictureRef = React.useRef<HTMLSpanElement | null>(null);
  const toggleRef = React.useRef<Toggle | null>(null);
  const [click] = React.useState(makeClick);
  /** Where the finger came down, and whether it has moved since. */
  const finger = React.useRef<{ y: number; moved: boolean } | null>(null);
  const dragged = React.useRef(false);

  React.useLayoutEffect(() => {
    const toggle = makeToggle({
      down: isNight(),
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      show: (at) => {
        if (pictureRef.current) pictureRef.current.style.backgroundPositionY = placeOf(at);
      },
      onSnap: (down) => {
        click.play(down ? "down" : "up");
        setNight(down);
      },
    });
    toggleRef.current = toggle;
    const takeAway = offerLever(toggle);
    return () => {
      takeAway();
      toggle.stop();
      click.stop();
    };
  }, [click]);

  React.useEffect(() => toggleRef.current?.follow(night), [night]);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = { y: event.clientY, moved: false };
    dragged.current = false;
    click.unlock();
    toggleRef.current?.press();
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const down = finger.current;
    if (!down) return;
    const by = event.clientY - down.y;
    if (!down.moved && Math.abs(by) < TAP) return;
    down.moved = dragged.current = true;
    toggleRef.current?.drag(by / TRAVEL);
  };

  const letGo = () => {
    // After a tap it is the click that turns it, right after this.
    if (finger.current) toggleRef.current?.release();
    finger.current = null;
  };

  const onClick = (event: React.MouseEvent) => {
    // A click with the keyboard has no count.
    if (event.detail && dragged.current) return;
    click.unlock();
    toggleRef.current?.flip();
  };

  return (
    <Reach
      type="button"
      role="switch"
      aria-checked={!night}
      aria-label={`${children}, light`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onClick={onClick}
    >
      {children}
      <Picture ref={pictureRef}>
        <Light />
        <Light data-on={night ? "" : undefined} />
      </Picture>
    </Reach>
  );
};

export default LightSwitch;
