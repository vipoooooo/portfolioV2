import {
  LIMITS,
  recentMessages,
  type AskError,
  type AskMessage,
} from "./contract";

export type { AskMessage } from "./contract";

export class AskFailure extends Error {
  readonly code: AskError;

  constructor(code: AskError) {
    super(code);
    this.code = code;
  }
}

interface AskOptions {
  signal: AbortSignal;
  /** Called with the whole answer so far, each time more arrives. */
  onText: (raw: string) => void;
}

const send = async (messages: AskMessage[], signal: AbortSignal) => {
  const body = JSON.stringify({
    messages: recentMessages(messages).map(({ role, content }) => ({
      role,
      content: content.slice(0, LIMITS.message),
    })),
  });
  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    signal,
  });
  // The firewall answers a 429 with its own page, so only the status counts.
  if (response.status === 429) throw new AskFailure("rate_limited");
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !response.body || !type.startsWith("text/plain")) {
    throw new AskFailure("unavailable");
  }
  return response.body;
};

/** Asks Claude through /api/ask. Rejects with an `AskFailure`. */
export const askClaude = async (
  messages: AskMessage[],
  { signal, onText }: AskOptions
): Promise<string> => {
  try {
    const reader = (await send(messages, signal)).getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      text += decoder.decode(value, { stream: !done });
      if (done) return text;
      onText(text);
    }
  } catch (error) {
    throw error instanceof AskFailure ? error : new AskFailure("unavailable");
  }
};
