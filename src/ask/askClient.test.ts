import { afterEach, describe, expect, it, vi } from "vitest";
import { askClaude, type AskMessage } from "./askClient";

const question: AskMessage[] = [{ role: "user", content: "Hi?" }];
const reply = (response: Response) => {
  const fetch = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const ask = (messages = question, onText: (text: string) => void = () => {}) =>
  askClaude(messages, { signal: new AbortController().signal, onText });

afterEach(() => vi.unstubAllGlobals());

describe("askClaude", () => {
  it("reports the answer as it grows", async () => {
    const parts = ["Vip", "hou ", "សួស្តី"];
    const bytes = new TextEncoder().encode(parts.join(""));
    const body = new ReadableStream({
      start(controller) {
        // Split inside a letter, as a network would.
        controller.enqueue(bytes.slice(0, 9));
        controller.enqueue(bytes.slice(9));
        controller.close();
      },
    });
    reply(new Response(body, { headers: { "content-type": "text/plain" } }));
    const seen: string[] = [];
    await expect(ask(question, (text) => seen.push(text))).resolves.toBe(
      parts.join("")
    );
    expect(seen.at(-1)).toBe(parts.join(""));
    expect(seen.join("")).not.toContain("\uFFFD");
  });

  it("maps a 429 with any body to rate_limited", async () => {
    reply(new Response("<html>Too many</html>", { status: 429 }));
    await expect(ask()).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("treats a web page or a lost connection as unavailable", async () => {
    reply(new Response("<html>", { headers: { "content-type": "text/html" } }));
    await expect(ask()).rejects.toMatchObject({ code: "unavailable" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError()));
    await expect(ask()).rejects.toMatchObject({ code: "unavailable" });
  });

  it("sends a short conversation the server accepts", async () => {
    const fetch = reply(
      new Response("ok", { headers: { "content-type": "text/plain" } })
    );
    const long: AskMessage[] = Array.from({ length: 21 }, (_, i) => ({
      role: i % 2 ? "assistant" : "user",
      content: "y".repeat(3000),
    }));
    long[20].content = "Last?";
    await ask(long);
    const { messages } = JSON.parse(fetch.mock.calls[0][1].body);
    expect(messages.length).toBeLessThanOrEqual(8);
    expect(messages[0].role).toBe("user");
    expect(messages.at(-1).content).toBe("Last?");
    expect(messages[0].content).toHaveLength(1200);
  });
});
