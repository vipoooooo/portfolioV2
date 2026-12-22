import React from "react";
import { AskFailure, askApi, type AskMessage } from "../../ask/askClient";
import { LIMITS } from "../../ask/contract";
import { localAnswer } from "../../ask/localAnswer";
import { parseAnswer } from "../../ask/parseAnswer";
import { answers, starters } from "../../data/answers.data";
import { AskContext, type AskEntry } from "./askContext";

/** Written answers are instant; a short pause makes them feel considered. */
const PAUSE_MS = 550;

type Answer = Pick<AskEntry, "answer" | "cards" | "next" | "failed">;

const conversation = (entries: AskEntry[]): AskMessage[] =>
  entries
    .filter((entry) => entry.done && !entry.failed)
    .flatMap((entry) => [
      { role: "user", content: entry.question },
      { role: "assistant", content: entry.answer },
    ]);

const written = (question: string): Answer | undefined => {
  const found = Object.hasOwn(answers, question)
    ? answers[question]
    : undefined;
  return found && { answer: found.text, cards: found.cards, next: found.next };
};

const instead = (question: string, error: unknown): Answer => {
  const found = localAnswer(question);
  if (found) return { answer: found.text, cards: found.cards, next: found.next };
  const limited = error instanceof AskFailure && error.code === "rate_limited";
  return {
    answer: limited
      ? "That’s a lot of questions! Try again later, or email me instead."
      : "I couldn’t get an answer just now. Try again, or pick one of these.",
    cards: [],
    next: starters,
    failed: true,
  };
};

const pause = () => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return new Promise((resolve) => setTimeout(resolve, still ? 0 : PAUSE_MS));
};

const AskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setPanelOpen] = React.useState(false);
  const [entries, setEntries] = React.useState<AskEntry[]>([]);
  /** The question being answered. Anything from an older one is ignored. */
  const current = React.useRef<AbortController | null>(null);
  const lastId = React.useRef(0);

  const stop = () => {
    current.current?.abort();
    current.current = null;
  };

  React.useEffect(() => stop, []);

  const reset = () => {
    stop();
    setEntries([]);
  };

  const setOpen = (next: boolean) => {
    setPanelOpen(next);
    if (next) return;
    stop();
    setEntries((now) => now.filter((entry) => entry.done));
  };

  const ask = async (text: string) => {
    const question = text.trim().slice(0, LIMITS.question);
    if (!question || current.current) return;
    const job = new AbortController();
    current.current = job;
    const id = ++lastId.current;

    setPanelOpen(true);
    setEntries((now) => [
      ...now,
      { id, question, answer: "", cards: [], next: [], done: false },
    ]);
    const update = (change: Partial<AskEntry>) => {
      if (current.current !== job) return;
      setEntries((now) =>
        now.map((entry) => (entry.id === id ? { ...entry, ...change } : entry))
      );
    };

    let answer = written(question);
    if (answer) {
      await pause();
    } else {
      try {
        const raw = await askApi(
          [...conversation(entries), { role: "user", content: question }],
          {
            signal: job.signal,
            onText: (soFar) => update({ answer: parseAnswer(soFar).text }),
          }
        );
        const { text: said, cards, next } = parseAnswer(raw);
        if (!said) throw new AskFailure("unavailable");
        answer = { answer: said, cards, next };
      } catch (error) {
        answer = instead(question, error);
      }
    }
    update({ ...answer, done: true });
    if (current.current === job) current.current = null;
  };

  return (
    <AskContext.Provider
      value={{ open, setOpen, ask: (text) => void ask(text), reset, entries }}
    >
      {children}
    </AskContext.Provider>
  );
};

export default AskProvider;
