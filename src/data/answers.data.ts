import type { ProjectId } from "./portfolio.data.js";

/** Written answers for the suggested questions: instant, free and accurate. */
export interface WrittenAnswer {
  text: string;
  cards: ProjectId[];
  next: string[];
}

export const starters: string[] = [
  "Which project should I see first?",
  "How does Viphou work?",
  "Does Viphou code too?",
];

export const answers: Record<string, WrittenAnswer> = {
  "Which project should I see first?": {
    text:
      "Start with SmartNas 4.0. It’s Viphou’s biggest project: a full redesign of a telecom app, from research to release.",
    cards: ["smartnas"],
    next: [
      "What did Viphou change in SmartNas?",
      "What else has Viphou worked on?",
    ],
  },
  "What else has Viphou worked on?": {
    text:
      "Three main projects so far: a telecom app, a tribunal’s public archive and a filing system for a ministry.",
    cards: ["smartnas", "eccc-website", "filelog"],
    next: ["How does Viphou work?", "Does Viphou code too?"],
  },
  "How does Viphou work?": {
    text:
      "Viphou starts by finding where people get stuck, then tests and refines. On SmartNas that meant months of user research, design rounds and usability testing. On Filelog it began with watching how one office tracked its paper.",
    cards: ["smartnas", "filelog"],
    next: ["What was hard about it?", "Does Viphou code too?"],
  },
  "Does Viphou code too?": {
    text: "Yes. Viphou was both designer and developer on Filelog.",
    cards: ["filelog"],
    next: ["Was Filelog ever built?", "How can I contact Viphou?"],
  },
  "How can I contact Viphou?": {
    text:
      "Email is best: vipoopoopoo@gmail.com. You can also reach out on Telegram at t.me/viph0u, or on LinkedIn.",
    cards: [],
    next: ["Which project should I see first?"],
  },
  "What did Viphou change in SmartNas?": {
    text:
      "The home screen now starts with what each person needs: balance, plans, benefits and shortcuts. Behind it is one consistent system, so home internet, loyalty and history all feel like the same app.",
    cards: ["smartnas"],
    next: ["What was hard about it?", "How does Viphou work?"],
  },
  "What was hard about it?": {
    text:
      "Making a very complex business feel simple. SmartNas carries many products and plans, and it has to work for all ages. Months of research, reviews and usability testing went into that.",
    cards: ["smartnas"],
    next: ["What else has Viphou worked on?", "How can I contact Viphou?"],
  },
  "What was Viphou’s role on the ECCC website?": {
    text:
      "Viphou was a web designer at Melon Rouge Agency and joined after the visual direction was set, then designed the components, refined the interactions and structured the archive and story pages.",
    cards: ["eccc-website"],
    next: ["How did Viphou handle such a sensitive subject?"],
  },
  "How did Viphou handle such a sensitive subject?": {
    text:
      "With restraint. Viphou worked closely with the brand director to keep the tone right, and made the history clear and precise instead of dramatic.",
    cards: ["eccc-website"],
    next: [
      "What was Viphou’s role on the ECCC website?",
      "What else has Viphou worked on?",
    ],
  },
  "What problem does Filelog solve?": {
    text:
      "Documents at a ministry office were tracked by hand, across paper, Google Drive and Sheets. Filelog puts sending, signing and tracking in one place.",
    cards: ["filelog"],
    next: ["Was Filelog ever built?", "Does Viphou code too?"],
  },
  "Was Filelog ever built?": {
    text:
      "Not fully. The internship ended before development, so Viphou handed over the research and a complete blueprint.",
    cards: ["filelog"],
    next: ["What else has Viphou worked on?", "How can I contact Viphou?"],
  },
};
