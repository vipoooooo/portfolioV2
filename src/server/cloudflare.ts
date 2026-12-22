import { LIMITS } from "../ask/contract.js";
import type { StreamAnswer } from "./handleAsk.js";

/** The open model that answers typed questions, on Cloudflare's free plan. */
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
/** Give up on a whole answer after this long, inside the function's 30s. */
const TIMEOUT_MS = 20_000;

/** Cloudflare's own limits, which a visitor can do nothing about. */
const REASONS: Record<number, string> = { 3036: "free limit", 3040: "busy" };

interface Login {
  accountId?: string;
  token?: string;
}

const failure = async (response: Response) => {
  const body = (await response.json().catch(() => null)) as {
    errors?: { code: number }[];
  } | null;
  const reason = REASONS[body?.errors?.[0]?.code ?? 0];
  return Object.assign(new Error("Cloudflare refused"), {
    status: reason ?? response.status,
  });
};

/** The complete lines of a streamed response. */
async function* readLines(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      rest += decoder.decode(value, { stream: !done });
      const lines = rest.split(/\r?\n/);
      rest = done ? "" : (lines.pop() ?? "");
      yield* lines;
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

/** Answers with an open model, using the brief as its instructions. */
export const askCloudflare = (
  brief: string,
  { accountId, token }: Login
): StreamAnswer =>
  async function* (messages, signal) {
    if (!accountId || !token) throw new Error("Cloudflare is not set up");

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          stream: true,
          max_completion_tokens: LIMITS.output,
          // Thinking is slower and uses up the free amount.
          chat_template_kwargs: { enable_thinking: false },
          messages: [{ role: "system", content: brief }, ...messages],
        }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
      }
    );
    if (!response.ok || !response.body) throw await failure(response);

    for await (const line of readLines(response.body)) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      const event = JSON.parse(data);
      if (event.error) throw new Error("Cloudflare stopped");
      const text = event.choices?.[0]?.delta?.content;
      if (typeof text === "string") yield text;
    }
  };
