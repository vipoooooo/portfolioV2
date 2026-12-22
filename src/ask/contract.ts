/** What the browser and /api/ask agree on. */
export interface AskMessage {
  role: "user" | "assistant";
  content: string;
}

export type AskError = "invalid" | "forbidden" | "rate_limited" | "unavailable";

export const LIMITS = {
  /** Characters in a question. */
  question: 400,
  /** Messages of the conversation that are sent along. */
  messages: 8,
  /** Characters in each earlier message. */
  message: 1200,
  /** Bytes in a request. */
  body: 16_384,
  /** Tokens in an answer, including the model's thinking. */
  output: 1024,
};

/** The latest part of a conversation, always starting with a question. */
export const recentMessages = (messages: AskMessage[]) => {
  const recent = messages.slice(-LIMITS.messages);
  const start = recent.findIndex((message) => message.role === "user");
  return start < 0 ? [] : recent.slice(start);
};
