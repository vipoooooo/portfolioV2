// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askCloudflare } from "./cloudflare";

const fetchMock = vi.fn<typeof fetch>();
const login = { accountId: "account", token: "token" };
const messages = [{ role: "user" as const, content: "Hi?" }];

const chunk = (delta: object) =>
  `data: ${JSON.stringify({ choices: [{ index: 0, delta }] })}\n\n`;

/** A reply arriving in exactly these pieces. */
const reply = (...pieces: (string | Uint8Array)[]) =>
  fetchMock.mockResolvedValueOnce(
    new Response(
      new ReadableStream({
        start(controller) {
          for (const piece of pieces) {
            controller.enqueue(
              typeof piece === "string"
                ? new TextEncoder().encode(piece)
                : piece
            );
          }
          controller.close();
        },
      })
    )
  );

const read = async (signal = new AbortController().signal) => {
  let text = "";
  for await (const part of askCloudflare("BRIEF", login)(messages, signal)) {
    text += part;
  }
  return text;
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("askCloudflare", () => {
  it("sends the brief and the conversation, with thinking off", async () => {
    reply(chunk({ content: "Hello" }), "data: [DONE]\n\n");
    await expect(read()).resolves.toBe("Hello");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://api.cloudflare.com/client/v4/accounts/account/ai/v1/chat/completions"
    );
    expect(new Headers(init!.headers).get("authorization")).toBe(
      "Bearer token"
    );
    expect(JSON.parse(init!.body as string)).toEqual({
      model: "@cf/google/gemma-4-26b-a4b-it",
      stream: true,
      max_completion_tokens: 1024,
      chat_template_kwargs: { enable_thinking: false },
      messages: [{ role: "system", content: "BRIEF" }, ...messages],
    });
  });

  it("reads an answer cut anywhere, even inside a letter", async () => {
    const bytes = new TextEncoder().encode(
      chunk({ role: "assistant", content: "" }) +
        chunk({ content: "សួស្តី, " }).replaceAll("\n", "\r\n") +
        ": keep-alive\n\n" +
        chunk({ content: "Viphou’s here." }) +
        "data: [DONE]\n\n"
    );
    reply(...Array.from(bytes, (_, i) => bytes.slice(i, i + 1)));
    await expect(read()).resolves.toBe("សួស្តី, Viphou’s here.");
  });

  it("never passes on the model's thinking", async () => {
    reply(
      chunk({ reasoning: "hmm", reasoning_content: "hmm", content: null }),
      chunk({ content: "Yes." })
    );
    await expect(read()).resolves.toBe("Yes.");
  });

  it("fails when an answer breaks off with an error", async () => {
    reply(chunk({ content: "Ye" }), 'data: {"error":{"message":"x"}}\n\n');
    await expect(read()).rejects.toThrow();
  });

  it("fails before asking when it has no account or key", async () => {
    for (const missing of [{ accountId: "a" }, { token: "t" }]) {
      const parts = askCloudflare("BRIEF", missing)(
        messages,
        new AbortController().signal
      );
      await expect(parts[Symbol.asyncIterator]().next()).rejects.toThrow();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["too many requests", 429, "{}", 429],
    ["not JSON", 502, "<html>", 502],
    // Not the visitor's doing, so not "too many questions".
    ["free amount used up", 429, '{"errors":[{"code":3036}]}', "free limit"],
    ["model is busy", 429, '{"errors":[{"code":3040}]}', "busy"],
  ])("reports why it failed: %s", async (_, status, body, expected) => {
    fetchMock.mockResolvedValueOnce(new Response(body, { status }));
    await expect(read()).rejects.toMatchObject({ status: expected });
  });

  describe("when Cloudflare goes quiet", () => {
    /** A reply that sends these pieces, then nothing until it is given up. */
    const stall = (...pieces: string[]) =>
      fetchMock.mockImplementationOnce(async (_, init) => {
        const signal = init!.signal!;
        return new Response(
          new ReadableStream({
            start(controller) {
              for (const piece of pieces) {
                controller.enqueue(new TextEncoder().encode(piece));
              }
              signal.addEventListener("abort", () =>
                controller.error(signal.reason)
              );
            },
          })
        );
      });
    /** A request that isn't even answered until it is given up. */
    const silence = () =>
      fetchMock.mockImplementationOnce(
        (_, init) =>
          new Promise((_, reject) => {
            const signal = init!.signal!;
            signal.addEventListener("abort", () => reject(signal.reason));
          })
      );

    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("asks again after 6 seconds without words", async () => {
      stall(chunk({ role: "assistant", content: "" }));
      reply(chunk({ content: "Hello" }));
      const answer = read();
      await vi.advanceTimersByTimeAsync(5_900);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(200);
      await expect(answer).resolves.toBe("Hello");
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("gives up after the second try", async () => {
      silence();
      silence();
      const answer = expect(read()).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(12_100);
      await answer;
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("never starts over once words have arrived", async () => {
      stall(chunk({ content: "Hel" }));
      const leaving = new AbortController();
      const answer = expect(read(leaving.signal)).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(10_000);
      expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(false);
      leaving.abort();
      await answer;
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("does not ask again for a visitor who left", async () => {
      silence();
      const leaving = new AbortController();
      const answer = expect(read(leaving.signal)).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(1_000);
      leaving.abort();
      await answer;
      await vi.advanceTimersByTimeAsync(10_000);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  it("stops when the visitor leaves", async () => {
    const leaving = new AbortController();
    reply(chunk({ content: "Hi" }));
    await read(leaving.signal);
    const { signal } = fetchMock.mock.calls[0][1]!;
    expect(signal!.aborted).toBe(false);
    leaving.abort();
    expect(signal!.aborted).toBe(true);
  });
});
