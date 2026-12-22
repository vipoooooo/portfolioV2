import React from "react";
import styled from "@emotion/styled";
import { color, font } from "../../theme/tokens";
import { stage } from "./stage";

const LOW = 2.5;
const FULL = 5;
const DURATION_MS = 700;
/** The ring is three quarters of a circle with a radius of 56. */
const ARC = 263.9;
const CIRCLE = 351.9;

const Stage = styled.button`
  ${stage}
`;

const Ring = styled.span`
  position: relative;
  width: 132px;
  height: 132px;

  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font: 600 24px/1 ${font.text};
    letter-spacing: -0.8px;
    color: #0b3d1b;
  }
`;

const RenewDemo: React.FC = () => {
  const [left, setLeft] = React.useState(LOW);
  const [goal, setGoal] = React.useState(LOW);
  const frame = React.useRef(0);

  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const renew = () => {
    const to = goal === FULL ? LOW : FULL;
    setGoal(to);
    cancelAnimationFrame(frame.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLeft(to);
      return;
    }
    const from = left;
    const start = performance.now();
    const step = (time: number) => {
      const done = Math.max(0, Math.min((time - start) / DURATION_MS, 1));
      setLeft(from + (to - from) * (1 - (1 - done) ** 4));
      if (done < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <Stage
      type="button"
      onClick={renew}
      aria-label={`Renew data, ${goal.toFixed(1)} GB left`}
    >
      <Ring>
        <svg
          width="132"
          height="132"
          viewBox="0 0 132 132"
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          transform="rotate(135)"
          aria-hidden="true"
        >
          <circle
            cx="66"
            cy="66"
            r="56"
            stroke="#e2ddd0"
            strokeDasharray={`${ARC} ${CIRCLE}`}
          />
          <circle
            cx="66"
            cy="66"
            r="56"
            stroke={color.green}
            strokeDasharray={`${(ARC * left) / FULL} ${CIRCLE}`}
          />
        </svg>
        <span>{left.toFixed(1)} GB</span>
      </Ring>
    </Stage>
  );
};

export default RenewDemo;
