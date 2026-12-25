import React from "react";
import styled from "@emotion/styled";
import { atNight, color, ease, media } from "../../theme/tokens";
import { useAsk } from "./askContext";

interface AskChipsProps {
  questions: string[];
  /** In the panel they stack; on a page they sit in a row. */
  stacked?: boolean;
}

const List = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 24px;

  &[data-stacked] {
    flex-direction: column;
    align-items: flex-start;
    margin-top: 0;
  }

  button {
    padding: 9px 15px;
    border-radius: 20px;
    font-size: 15px;
    font-weight: 500;
    line-height: 21px;
    text-align: left;
    background: ${color.base};
    color: ${color.ink};
    transition: background-color 0.2s ease, transform 0.22s ${ease.out};
  }

  &[data-stacked] button {
    background: ${color.raised};
    box-shadow: 0 0 0 1px ${color.edge};
  }

  ${media.hover} {
    button:hover {
      background: ${color.baseHover};
    }

    &[data-stacked] button:hover {
      background: ${color.base};
    }

    ${atNight}[data-stacked] button:hover {
      background: ${color.baseHover};
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    button:active {
      transform: scale(0.97);
    }
  }
`;

/** Questions that open the panel and ask themselves. */
const AskChips: React.FC<AskChipsProps> = ({ questions, stacked }) => {
  const { ask } = useAsk();

  return (
    <List data-stacked={stacked ? "" : undefined}>
      {questions.map((question) => (
        <button key={question} type="button" onClick={() => ask(question)}>
          {question}
        </button>
      ))}
    </List>
  );
};

export default AskChips;
