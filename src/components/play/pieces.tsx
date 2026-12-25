import React from "react";
import styled from "@emotion/styled";
import { color, ease } from "../../theme/tokens";
import StatusTag from "../shared/StatusTag";
import { WAITING } from "../shared/statuses";
import { BalanceContext } from "./balance";

/** Covers a piece, so that it can be pressed as well as dragged. */
const Cover = styled.button`
  position: absolute;
  inset: 0;
  width: 100%;
  border-radius: 34px;
  cursor: inherit;
  touch-action: inherit;

  &:focus-visible {
    outline: 3px solid ${color.focus};
    outline-offset: 3px;
  }
`;

interface PressProps extends React.ComponentPropsWithoutRef<"button"> {
  onPress: () => void;
}

/** The table tells a press from a drag, and only passes presses on. */
const Press: React.FC<PressProps> = ({ onPress, ...props }) => (
  <Cover
    {...props}
    type="button"
    data-press=""
    // A pointer's own click also comes after a drag. The table's has no detail,
    // and neither has the keyboard's.
    onClick={(event) => event.detail === 0 && onPress()}
  />
);

const LOW = 2.5;
const FULL = 5;
const RENEW_MS = 700;
/** The ring is three quarters of a circle with a radius of 74. */
const ARC = 348.7;
const CIRCLE = 465;

/** SmartNas: how much data is left. A press renews it. */
export const DataRing: React.FC = () => {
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
      const done = Math.max(0, Math.min((time - start) / RENEW_MS, 1));
      setLeft(from + (to - from) * (1 - (1 - done) ** 4));
      if (done < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <div className="ring">
      <svg
        style={{ margin: "auto" }}
        width="174"
        height="174"
        viewBox="0 0 174 174"
        fill="none"
        strokeWidth="14"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <g transform="rotate(135 87 87)">
          <circle cx="87" cy="87" r="74" stroke="#24322a" strokeDasharray={`${ARC} ${CIRCLE}`} />
          <circle
            cx="87"
            cy="87"
            r="74"
            stroke={color.greenBright}
            strokeDasharray={`${(ARC * left) / FULL} ${CIRCLE}`}
          />
        </g>
      </svg>
      <span className="cap">{left.toFixed(1)} GB</span>
      <small>Internet data</small>
      <b>Active</b>
      <Press onPress={renew} aria-label={`Renew data, ${goal.toFixed(1)} GB left`} />
    </div>
  );
};

/** Where the document on the ticket can be. The card is dark, unlike the site. */
const STEPS = [
  { label: "Sent", background: "#dce9ff", color: "#0a4fa0", note: "On its way to the office" },
  { label: "Waiting", background: "#ffd23f", color: "#3b2c00", note: "Sent to the office for review" },
  { label: "Signed", background: "#cd39ff", color: "#ffffff", note: "Signed and sent back" },
];

const TicketTag = styled(StatusTag)`
  --tag-padding: 9px;
  border-radius: 12px;
  font-size: 12px;
  line-height: 22px;
`;

/** Filelog: a press moves the document along. */
export const Ticket: React.FC = () => {
  const [step, setStep] = React.useState(WAITING);
  const { label, note } = STEPS[step % STEPS.length];

  return (
    <div className="tick">
      <div className="t">
        <span className="tag" style={{ background: "#4b1a68", color: "#e5b3ff" }}>
          Letter in & out
        </span>
        <TicketTag step={step} list={STEPS} />
      </div>
      <h3>Budget request</h3>
      <p>{note}</p>
      <div className="file">
        <svg width="14" height="17" viewBox="0 0 14 17" aria-hidden="true">
          <path
            d="M2 0h6l6 6v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2C0 .9.9 0 2 0Z"
            fill="#cd39ff"
          />
        </svg>
        report.pdf<span>13 kB</span>
      </div>
      <Press
        onPress={() => setStep(step + 1)}
        aria-label={`Budget request, ${label}. Move it along`}
      />
    </div>
  );
};

/** Adds to the balance on the other piece. */
export const TopUp: React.FC = () => {
  const { topUp } = React.useContext(BalanceContext);
  return (
    <span className="chip" style={{ background: "#30d158", color: "#06270f" }}>
      Top up
      <Press onPress={topUp} aria-label="Top up the balance" />
    </span>
  );
};

const DIGIT_HEIGHT = 24;

const Digits = styled.span`
  display: flex;
  height: ${DIGIT_HEIGHT}px;
  overflow: hidden;
  line-height: ${DIGIT_HEIGHT}px;
  font-variant-numeric: tabular-nums;

  span {
    display: block;
    height: ${DIGIT_HEIGHT}px;
  }

  [data-digit] {
    transition: transform 0.55s ${ease.out};
  }

  @media (prefers-reduced-motion: reduce) {
    [data-digit] {
      transition: none;
    }
  }
`;

/** Rises from the balance as the money arrives. */
const Added = styled.span`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  text-align: center;
  color: ${color.green};
  opacity: 0;
  pointer-events: none;

  @media (prefers-reduced-motion: no-preference) {
    animation: money-added 0.9s ${ease.outCubic};
  }

  @keyframes money-added {
    from {
      opacity: 0;
      transform: translateY(22px);
    }
    30%,
    60% {
      opacity: 1;
    }
    to {
      opacity: 0;
      transform: translateY(-14px);
    }
  }
`;

/** The balance rolls, so you can see that the money arrived. */
export const Balance: React.FC = () => {
  const { cents, presses, added, topUp } = React.useContext(BalanceContext);
  const amount = (cents / 100).toFixed(2);

  return (
    <>
      {added > 0 && (
        <Added key={presses} className="chip" aria-hidden="true">
          + ${added}
        </Added>
      )}
      <span className="chip" style={{ background: "#ffd23f", color: "#3b2c00" }}>
        <Digits aria-hidden="true">
          {[...amount].map((character, index) => {
            // Counted from the right, so cents stay cents as the sum grows.
            const key = amount.length - index;
            if (!/\d/.test(character)) return <span key={key}>{character}</span>;
            return (
              <span
                key={key}
                data-digit=""
                style={{ transform: `translateY(${-DIGIT_HEIGHT * Number(character)}px)` }}
              >
                {[..."0123456789"].map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            );
          })}
        </Digits>
        USD
        <Press onPress={topUp} aria-label={`Balance ${amount} USD. Top it up`} />
      </span>
    </>
  );
};

const Track = styled.div`
  position: relative;
  width: 78px;
  height: 46px;
  border-radius: 30px;
  background: #d5cfc2;
  transition: background-color 0.2s ease;

  &[data-on] {
    background: ${color.greenBright};
  }

  i {
    position: absolute;
    left: 4px;
    top: 4px;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: #ffffff;
    transition: transform 0.3s ${ease.out};
  }

  &[data-on] i {
    transform: translateX(32px);
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      transition: none;
    }
  }
`;

export const Switch: React.FC = () => {
  const [on, setOn] = React.useState(true);
  return (
    <Track className="tile" data-on={on ? "" : undefined}>
      <i />
      <Press role="switch" aria-checked={on} aria-label="A switch" onPress={() => setOn(!on)} />
    </Track>
  );
};
