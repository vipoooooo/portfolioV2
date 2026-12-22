import React from "react";
import type { ProjectId } from "../../data/portfolio.data";

export interface AskEntry {
  id: number;
  question: string;
  /** Empty while the AI is still thinking. */
  answer: string;
  cards: ProjectId[];
  next: string[];
  done: boolean;
  /** An apology instead of an answer: not part of the conversation. */
  failed?: boolean;
}

interface AskState {
  open: boolean;
  setOpen: (open: boolean) => void;
  ask: (question: string) => void;
  reset: () => void;
  entries: AskEntry[];
}

export const AskContext = React.createContext<AskState>({
  open: false,
  setOpen: () => {},
  ask: () => {},
  reset: () => {},
  entries: [],
});

export const useAsk = () => React.useContext(AskContext);
