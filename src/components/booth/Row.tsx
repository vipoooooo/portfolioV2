import React from "react";
import type { Words } from "./words";
import { Row as Line } from "./styles";

export interface Choice {
  id: "retry" | "stop" | "again" | "change" | "stick" | "save";
  label: string;
  quiet?: boolean;
}
interface Props {
  phase: string;
  trouble: string | null;
  words: Words;
  choices: Choice[];
  onChoose: (id: Choice["id"]) => void;
}

/** What the machine in front says, and what can be done now. */
const Row: React.FC<Props> = ({ phase, trouble, words: { title, text }, choices, onChoose }) => (
  <Line data-phase={phase} data-trouble={(phase === "idle" && trouble) || undefined}>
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
