import { getProject, type ProjectId } from "../data/portfolio.data";

const MAX_CARDS = 3;
const MAX_NEXT = 2;
const MAX_NEXT_LENGTH = 90;

/** The lines the AI adds for the panel: project cards and follow-ups. */
const CONTROL = /\s*\**\b(?:CARDS|NEXT)\b\**:/;
/** A last line that may be the start of one that is still arriving. */
const ARRIVING = /(?:^|\n)\s*\**(?:C(?:A(?:R(?:DS?)?)?)?|N(?:E(?:XT?)?)?)$/;

/** Splits an answer, even half of one, into its text, cards and follow-ups. */
export const parseAnswer = (raw: string) => {
  const at = raw.search(CONTROL);
  const text = (at < 0 ? raw.replace(ARRIVING, "") : raw.slice(0, at)).trim();
  const line = (name: string) =>
    raw.match(new RegExp(`\\b${name}\\**:(.*)`))?.[1] ?? "";

  const cards = new Set<ProjectId>();
  for (const word of line("CARDS").split(/[\s,]+/)) {
    const project = getProject(word);
    if (project && cards.size < MAX_CARDS) cards.add(project.id);
  }
  const next = line("NEXT")
    .split("|")
    .map((question) => question.trim())
    .filter((question) => question && question.length <= MAX_NEXT_LENGTH)
    .slice(0, MAX_NEXT);
  return { text, cards: [...cards], next };
};
