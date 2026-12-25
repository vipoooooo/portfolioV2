import React from "react";
import type { Words } from "./words";
import { Row as Line } from "./styles";

export interface Choice {
  id: "retry" | "stop" | "again" | "save";
  label: string;
  quiet?: boolean;
}
interface Props {
  phase: string;
  words: Words;
  choices: Choice[];
  onChoose: (id: Choice["id"]) => void;
}

/** What the machine says, and what can be done now. */
const Row: React.FC<Props> = ({ phase, words: { title, text }, choices, onChoose }) => (
  <Line data-phase={phase}>
    {title && (
      <p>
        <b>{title}</b>
        <span>{text}</span>
      </p>
    )}
    <div>
      {choices.map(({ id, label, quiet }) => (
        <button key={id} type="button" data-quiet={quiet || undefined} onClick={() => onChoose(id)}>{label}</button>
      ))}
    </div>
  </Line>
);

export default Row;
