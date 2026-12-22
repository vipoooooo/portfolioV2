import React from "react";
import styled from "@emotion/styled";
import { color, ease, font } from "../../theme/tokens";
import { stage } from "./stage";

const START_CENTS = 20;
const MOST_CENTS = 9000;
const DIGIT_HEIGHT = 48;

const Stage = styled.div`
  ${stage}
`;

const Balance = styled.div`
  display: flex;
  justify-content: center;
  height: ${DIGIT_HEIGHT}px;
  overflow: hidden;
  font: 600 42px/${DIGIT_HEIGHT}px ${font.text};
  font-variant-numeric: tabular-nums;
  letter-spacing: -1.6px;
  color: ${color.ink};
`;

const Digit = styled.span`
  display: block;
  height: ${DIGIT_HEIGHT}px;
  transition: transform 0.55s ${ease.out};

  span {
    display: block;
    height: ${DIGIT_HEIGHT}px;
  }
`;

const Amounts = styled.div`
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;

  button {
    height: 38px;
    padding: 0 16px;
    border-radius: 20px;
    font: 600 14px/1 ${font.text};
    background: ${color.page};
    color: ${color.ink};
    transition: transform 0.22s ${ease.out};
  }

  @media (prefers-reduced-motion: no-preference) {
    button:active {
      transform: scale(0.92);
    }
  }
`;

const TopUpDemo: React.FC = () => {
  const [cents, setCents] = React.useState(START_CENTS);
  const balance = `$${(cents / 100).toFixed(2)}`;

  const add = (dollars: number) =>
    setCents((now) => (now > MOST_CENTS ? START_CENTS : now + dollars * 100));

  return (
    <Stage>
      <div>
        <Balance role="img" aria-label={`Balance ${balance}`}>
          {[...balance].map((character, index) => {
            // Counted from the right, so cents stay cents as the sum grows.
            const key = balance.length - index;
            if (!/\d/.test(character)) return <span key={key}>{character}</span>;
            return (
              <Digit
                key={key}
                style={{
                  transform: `translateY(${-DIGIT_HEIGHT * Number(character)}px)`,
                }}
              >
                {[..."0123456789"].map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </Digit>
            );
          })}
        </Balance>
        <Amounts>
          {[1, 2, 5].map((dollars) => (
            <button key={dollars} type="button" onClick={() => add(dollars)}>
              + ${dollars}
            </button>
          ))}
        </Amounts>
      </div>
    </Stage>
  );
};

export default TopUpDemo;
