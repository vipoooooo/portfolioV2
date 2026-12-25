import React from "react";
import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import { LIMITS } from "../../ask/contract";
import { starters } from "../../data/answers.data";
import { getProject, type ProjectId } from "../../data/portfolio.data";
import { useNarrow } from "../../hooks/useNarrow";
import { atNight, color, dimmed, ease, font, media, radius } from "../../theme/tokens";
import AskChips from "./AskChips";
import AskFace from "./AskFace";
import { useAsk, type AskEntry } from "./askContext";

const arrive = keyframes`
  from {
    opacity: 0;
    transform: translateY(8px);
  }
`;

const Scrim = styled.div`
  display: none;

  ${media.narrow} {
    position: fixed;
    z-index: 35;
    inset: 0;
    display: block;
    background: rgba(20, 18, 14, 0.35);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s ease;

    &[data-open] {
      opacity: 1;
      pointer-events: auto;
    }

    /* A dark page needs more of it, or the sheet does not come forward. */
    ${atNight} {
      background: rgba(5, 4, 2, 0.62);
    }
  }
`;

const Sheet = styled.section`
  position: fixed;
  z-index: 40;
  right: 16px;
  top: 16px;
  bottom: 16px;
  display: flex;
  flex-direction: column;
  width: 384px;
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.wash};
  transition: transform 0.5s ${ease.out};

  &:focus {
    outline: 0;
  }

  &[inert] {
    visibility: hidden;
    transform: translateX(420px);
    transition: transform 0.5s ${ease.out}, visibility 0s 0.5s;
  }

  ${media.floatPanel} {
    box-shadow: 0 20px 70px ${color.shade};
  }

  ${media.narrow} {
    left: 0;
    right: 0;
    top: auto;
    bottom: 0;
    width: auto;
    height: min(86dvh, 720px);
    border-radius: ${radius.tile}px ${radius.tile}px 0 0;

    &[inert] {
      transform: translateY(105%);
    }
  }
`;

const Header = styled.header`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 12px 12px 20px;
  font-weight: 600;
  color: ${color.ink};

  h2 {
    flex: 1;
    font: inherit;
  }

  button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: ${color.muted};
    transition: background-color 0.2s ease;
  }

  ${media.hover} {
    button:hover {
      background: ${color.baseHover};
    }
  }
`;

const Log = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
  padding: 8px 20px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;

  & > * {
    flex: none;
    animation: ${arrive} 0.3s ${ease.outCubic};
  }
`;

const Hello = styled.div`
  margin-top: auto;

  h3 {
    font: 500 26px/31px ${font.display};
    letter-spacing: -0.7px;
    color: ${color.ink};
  }

  p {
    margin: 8px 0 4px;
    font-size: 15px;
    line-height: 22px;
  }
`;

const Question = styled.p`
  align-self: flex-end;
  max-width: 85%;
  padding: 9px 16px;
  border-radius: 22px 22px 6px 22px;
  font-size: 15px;
  line-height: 22px;
  overflow-wrap: anywhere;
  background: ${color.dark};
  color: ${color.page};
`;

const Answer = styled.p`
  font-size: 15.5px;
  line-height: 24px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: ${color.ink};
`;

const Card = styled(Link)`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px;
  border-radius: ${radius.card}px;
  background: ${color.raised};
  box-shadow: 0 0 0 1px ${color.edge};
  transition: transform 0.22s ${ease.out};

  img {
    flex: none;
    width: 76px;
    height: 60px;
    border-radius: 14px;
    object-fit: cover;
    background: ${color.base};
    ${dimmed()}
  }

  b,
  span span {
    display: block;
    line-height: 20px;
  }

  b {
    font-size: 15px;
    font-weight: 600;
    color: ${color.ink};
  }

  span span {
    font-size: 14px;
    color: ${color.muted};
  }

  @media (prefers-reduced-motion: no-preference) {
    &:active {
      transform: scale(0.98);
    }
  }
`;

const Form = styled.form`
  display: flex;
  align-items: center;
  margin: 0 12px;
  padding: 5px;
  border-radius: 28px;
  background: ${color.page};
  box-shadow: 0 0 0 1px ${color.edge};

  &:focus-within {
    box-shadow: 0 0 0 2px ${color.dark};
  }

  input {
    flex: 1;
    height: 42px;
    padding: 0 14px;
    font-size: 16px;
  }

  input:focus-visible {
    outline: 0;
  }

  input::placeholder {
    color: ${color.muted};
  }

  button {
    display: grid;
    flex: none;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: ${color.dark};
    color: ${color.page};
    transition: opacity 0.2s ease, transform 0.22s ${ease.out};
  }

  button:disabled {
    opacity: 0.25;
  }

  @media (prefers-reduced-motion: no-preference) {
    button:active {
      transform: scale(0.92);
    }
  }
`;

const Note = styled.p`
  padding: 9px 20px 13px;
  font-size: 13px;
  line-height: 18px;
  text-align: center;
  color: ${color.muted};
`;

const Icon: React.FC<{ path: string }> = ({ path }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

const ProjectCard: React.FC<{ id: ProjectId; onOpen: () => void }> = ({
  id,
  onOpen,
}) => {
  const project = getProject(id);
  if (!project) return null;
  return (
    <Card to={`/project/${id}`} onClick={onOpen}>
      <img src={project.thumb} alt="" />
      <span>
        <b>{project.name}</b>
        <span>{project.meta}</span>
      </span>
    </Card>
  );
};

interface ExchangeProps {
  entry: AskEntry;
  isLast: boolean;
  onOpenProject: () => void;
}

const Exchange: React.FC<ExchangeProps> = ({
  entry,
  isLast,
  onOpenProject,
}) => (
  <>
    <Question>{entry.question}</Question>
    {entry.answer ? (
      <Answer>{entry.answer}</Answer>
    ) : (
      <div role="img" aria-label="Thinking">
        <AskFace busy />
      </div>
    )}
    {entry.cards.map((id) => (
      <ProjectCard key={id} id={id} onOpen={onOpenProject} />
    ))}
    {isLast && entry.next.length > 0 && (
      <AskChips stacked questions={entry.next} />
    )}
  </>
);

const AskPanel: React.FC = () => {
  const { open, setOpen, ask, reset, entries } = useAsk();
  const [question, setQuestion] = React.useState("");
  const panelRef = React.useRef<HTMLElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const logRef = React.useRef<HTMLDivElement | null>(null);
  const narrow = useNarrow();
  const busy = entries.some((entry) => !entry.done);

  React.useLayoutEffect(() => {
    if (!open) return;
    document.body.dataset.asking = "";
    return () => {
      delete document.body.dataset.asking;
    };
  }, [open]);

  const takeFocus = React.useEffectEvent(() => {
    // On a phone, focusing the field would bring up the keyboard at once.
    const target = narrow ? panelRef.current : inputRef.current;
    target?.focus({ preventScroll: true });
  });

  React.useLayoutEffect(() => {
    if (open) takeFocus();
  }, [open]);

  // A pressed suggestion or send button goes away, and would take focus along.
  React.useLayoutEffect(() => {
    const active = document.activeElement;
    const isLost = active === document.body || active?.matches(":disabled");
    if (open && isLost) takeFocus();
  }, [open, entries.length]);

  React.useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  });

  React.useLayoutEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !question.trim()) return;
    ask(question);
    setQuestion("");
  };

  return (
    <>
      <Scrim
        data-open={open ? "" : undefined}
        onClick={() => setOpen(false)}
      />
      <Sheet
        ref={panelRef}
        id="ask-panel"
        aria-label="Ask about Viphou"
        tabIndex={-1}
        inert={!open}
      >
        <Header>
          <AskFace />
          <h2>Ask about Viphou</h2>
          <button type="button" aria-label="Start over" onClick={reset}>
            <Icon path="M3 9a6 6 0 1 0 2-4.5L3 6.2M3 2.8v3.4h3.4" />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
          >
            <Icon path="m4 4 10 10M14 4 4 14" />
          </button>
        </Header>
        {/* aria-busy holds back announcements until an answer is complete. */}
        <Log ref={logRef} aria-live="polite" aria-busy={busy}>
          {entries.length === 0 && (
            <>
              <Hello>
                <h3>Hey, ask away.</h3>
                <p>
                  I know Viphou’s projects, how they were made and how to get
                  in touch.
                </p>
              </Hello>
              <AskChips stacked questions={starters} />
            </>
          )}
          {entries.map((entry, index) => (
            <Exchange
              key={entry.id}
              entry={entry}
              isLast={index === entries.length - 1}
              onOpenProject={() => {
                if (narrow) setOpen(false);
              }}
            />
          ))}
        </Log>
        <Form onSubmit={submit}>
          <input
            ref={inputRef}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={LIMITS.question}
            autoComplete="off"
            placeholder="Ask anything about my work"
            aria-label="Your question"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={busy || !question.trim()}
          >
            <Icon path="M9 15V3.5M4 8l5-5 5 5" />
          </button>
        </Form>
        <Note>Answers come from AI and can be wrong. Email me to be sure.</Note>
      </Sheet>
    </>
  );
};

export default AskPanel;
