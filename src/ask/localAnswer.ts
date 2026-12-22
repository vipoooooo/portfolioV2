import { answers, type WrittenAnswer } from "../data/answers.data";

const topics: [RegExp, string][] = [
  [
    /contact|email|hire|reach|telegram|linkedin/,
    "How can I contact Viphou?",
  ],
  [/smartnas|telecom|smart axiata/, "What did Viphou change in SmartNas?"],
  [
    /eccc|tribunal|khmer|court/,
    "What was Viphou’s role on the ECCC website?",
  ],
  [/filelog|ministry|document/, "What problem does Filelog solve?"],
  [/code|develop|engineer|build/, "Does Viphou code too?"],
  [/process|work.*how|how.*work|research/, "How does Viphou work?"],
  [/project|portfolio|worked/, "What else has Viphou worked on?"],
];

/** The closest written answer, for when the AI cannot be reached. */
export const localAnswer = (question: string): WrittenAnswer | undefined => {
  const text = question.toLowerCase();
  const topic = topics.find(([pattern]) => pattern.test(text));
  return topic && answers[topic[1]];
};
