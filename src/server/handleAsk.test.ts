// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AskMessage } from "../ask/askClient";
import { handleAsk, type StreamAnswer } from "./handleAsk";

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://site.test/api/ask", {
    method: "POST",
    headers: { host: "site.test", origin: "https://site.test", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const user = (content: string): AskMessage => ({ role: "user", content });
const assistant = (content: string): AskMessage => ({
  role: "assistant",
  content,
});

const answering = (...parts: string[]) =>
  vi.fn<StreamAnswer>(async function* () {
    yield* parts;
  });
const failing = (error: unknown) =>
  // eslint-disable-next-line require-yield
  vi.fn<StreamAnswer>(async function* () {
    throw error;
  });

afterEach(() => vi.restoreAllMocks());

describe("handleAsk", () => {
  it("streams the answer as plain text", async () => {
    const stream = answering("", "Hello ", "there");
    const response = await handleAsk(post({ messages: [user("Hi?")] }), {
      stream,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.text()).resolves.toBe("Hello there");
  });

  it.each([
    ["another site", { origin: "https://evil.test" }],
    ["no origin", { origin: "" }],
    ["a broken origin", { origin: "null" }],
  ])("refuses other sites: %s", async (_, headers) => {
    const stream = answering("no");
    const response = await handleAsk(
      post({ messages: [user("Hi?")] }, headers),
      { stream }
    );
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "forbidden" });
    expect(stream).not.toHaveBeenCalled();
  });

  it.each<[string, unknown]>([
    ["not JSON", "{"],
    ["null", "null"],
    ["no messages", {}],
    ["empty list", { messages: [] }],
    ["blank question", { messages: [user("  ")] }],
    ["401 characters", { messages: [user("x".repeat(401))] }],
    ["starts with an answer", { messages: [assistant("a"), user("b")] }],
    ["ends with an answer", { messages: [user("a"), assistant("b")] }],
    ["unknown role", { messages: [{ role: "system", content: "x" }] }],
    ["content is not text", { messages: [{ role: "user", content: [] }] }],
    ["a null message", { messages: [null] }],
    [
      "an earlier message is too long",
      { messages: [user("a"), assistant("x".repeat(1201)), user("b")] },
    ],
    ["over 16 KB", { messages: [user("a")], extra: "x".repeat(17_000) }],
  ])("refuses bad input before calling the AI: %s", async (_, body) => {
    const stream = answering("no");
    const response = await handleAsk(post(body), { stream });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "invalid" });
    expect(stream).not.toHaveBeenCalled();
  });

  it("sends only the last 8 messages, starting with a user message", async () => {
    const stream = answering("ok");
    const messages = Array.from({ length: 11 }, (_, i) =>
      i % 2 ? assistant(`${i}`) : user(`${i}`)
    );
    await handleAsk(post({ messages }), { stream });
    expect(stream.mock.calls[0][0].map((m) => m.content)).toEqual([
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
    ]);
  });

  it("returns 503 when the AI fails before any text", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    for (const stream of [failing(new Error("down")), answering()]) {
      const response = await handleAsk(post({ messages: [user("Hi?")] }), {
        stream,
      });
      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({ error: "unavailable" });
    }
  });

  it("returns 429 when the AI is rate limited", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const response = await handleAsk(post({ messages: [user("Hi?")] }), {
      stream: failing(Object.assign(new Error("slow"), { status: 429 })),
    });
    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toEqual({ error: "rate_limited" });
  });

  it("stops a spammer before the AI is asked", async () => {
    const stream = answering("ok");
    const allow = vi.fn((visitor: string) => visitor !== "203.0.113.7");
    const ask = (address: string, body: unknown = { messages: [user("Hi?")] }) =>
      handleAsk(post(body, { "x-vercel-forwarded-for": address }), {
        stream,
        allow,
      });
    const refused = await ask("203.0.113.7");
    expect(refused.status).toBe(429);
    await expect(refused.json()).resolves.toEqual({ error: "rate_limited" });
    expect(stream).not.toHaveBeenCalled();
    expect((await ask("203.0.113.8")).status).toBe(200);

    // Mistakes never reach the AI, so they don't use up a visitor's share.
    allow.mockClear();
    expect((await ask("203.0.113.8", "{")).status).toBe(400);
    expect(allow).not.toHaveBeenCalled();
  });

  it("stops asking the AI when the visitor leaves", async () => {
    let signal: AbortSignal | undefined;
    const stream: StreamAnswer = async function* (_, given) {
      signal = given;
      yield "Hel";
      await new Promise(() => {});
    };
    const response = await handleAsk(post({ messages: [user("Hi?")] }), {
      stream,
    });
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel();
    expect(signal?.aborted).toBe(true);
  });

  it("logs no question text", async () => {
    const lines: unknown[][] = [];
    for (const method of ["log", "info", "warn", "error"] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        lines.push(args);
      });
    }
    await handleAsk(post({ messages: [user("my secret")] }), {
      stream: failing(new Error("cannot answer: my secret")),
    });
    await handleAsk(post("my secret"), { stream: answering("x") });
    expect(lines.length).toBeGreaterThan(0);
    expect(JSON.stringify(lines)).not.toContain("secret");
  });
});
