import Anthropic from "@anthropic-ai/sdk";
import { buildBrief } from "../src/ask/brief.js";
import { LIMITS } from "../src/ask/contract.js";
import { handleAsk, type StreamAnswer } from "../src/server/handleAsk.js";

/** Which Claude answers typed questions. Haiku needs `fallbacks` removed. */
const MODEL = "claude-opus-5-6";

export const config = { maxDuration: 30 };

const brief = buildBrief();

const stream: StreamAnswer = async function* (messages, signal) {
  // Reads ANTHROPIC_API_KEY. Made per request, so a missing key is a 503.
  const client = new Anthropic({ maxRetries: 1, timeout: 25_000 });
  const answer = client.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: LIMITS.output,
      output_config: { effort: "low" },
      // If a safety check declines by mistake, another model answers instead.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        { type: "text", text: brief, cache_control: { type: "ephemeral" } },
      ],
      messages,
    },
    { signal }
  );
  for await (const event of answer) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
    if (
      event.type === "message_delta" &&
      event.delta.stop_reason === "refusal"
    ) {
      throw new Error("declined");
    }
  }
};

export async function POST(request: Request) {
  return handleAsk(request, { stream });
}
