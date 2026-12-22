import {
  LIMITS,
  recentMessages,
  type AskError,
  type AskMessage,
} from "../ask/contract.js";
import { visitorOf } from "./visitorLimit.js";

export type StreamAnswer = (
  messages: AskMessage[],
  signal: AbortSignal
) => AsyncIterable<string>;

const STATUS: Record<AskError, number> = {
  invalid: 400,
  forbidden: 403,
  rate_limited: 429,
  unavailable: 503,
};
const NO_STORE = { "cache-control": "no-store" };

const refuse = (error: AskError) =>
  Response.json({ error }, { status: STATUS[error], headers: NO_STORE });

const isSameSite = (request: Request) => {
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    return origin.host === request.headers.get("host");
  } catch {
    return false;
  }
};

const isMessage = (value: unknown): value is AskMessage => {
  if (typeof value !== "object" || value === null) return false;
  const { role, content } = value as Record<string, unknown>;
  return (
    (role === "user" || role === "assistant") &&
    typeof content === "string" &&
    content.trim() !== "" &&
    content.length <= LIMITS.message
  );
};

/** The messages to answer, or null if anything about them is wrong. */
const readMessages = async (request: Request) => {
  if (Number(request.headers.get("content-length")) > LIMITS.body) return null;
  const body = await request.text();
  if (new TextEncoder().encode(body).length > LIMITS.body) return null;

  let messages: unknown;
  try {
    messages = JSON.parse(body)?.messages;
  } catch {
    return null;
  }
  if (!Array.isArray(messages) || !messages.every(isMessage)) return null;
  const last = messages.at(-1);
  if (messages[0]?.role !== "user" || last?.role !== "user") return null;
  if (last.content.length > LIMITS.question) return null;
  return recentMessages(messages);
};

const statusOf = (error: unknown) =>
  (error as { status?: unknown } | null)?.status;

/** Checks a question, then streams the AI's answer as plain text. */
export const handleAsk = async (
  request: Request,
  {
    stream,
    allow = () => true,
  }: { stream: StreamAnswer; allow?: (visitor: string) => boolean }
): Promise<Response> => {
  if (!isSameSite(request)) return refuse("forbidden");
  const messages = await readMessages(request);
  if (!messages) return refuse("invalid");
  if (!allow(visitorOf(request.headers))) return refuse("rate_limited");

  const leaving = new AbortController();
  request.signal.addEventListener("abort", () => leaving.abort());
  const parts = stream(messages, leaving.signal)[Symbol.asyncIterator]();

  // Wait for the first words, so a failure can still set the status.
  let first = "";
  try {
    while (!first) {
      const { done, value } = await parts.next();
      if (done) return refuse("unavailable");
      first = value;
    }
  } catch (error) {
    const status = statusOf(error);
    // Only the status: an error's message could quote the visitor.
    console.error("ask: AI failed", { status: status ?? "none" });
    return refuse(status === 429 ? "rate_limited" : "unavailable");
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
    },
    async pull(controller) {
      try {
        const { done, value } = await parts.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      } catch (error) {
        console.error("ask: answer cut off", {
          status: statusOf(error) ?? "none",
        });
        controller.error(new Error("cut off"));
      }
    },
    cancel() {
      leaving.abort();
    },
  });
  return new Response(body, {
    headers: { ...NO_STORE, "content-type": "text/plain; charset=utf-8" },
  });
};
