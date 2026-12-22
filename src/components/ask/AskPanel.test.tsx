import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { answers, starters } from "../../data/answers.data";
import NewSite from "../site/NewSite";
import { restoreBrowser, stubBrowser } from "../../test/browser";

const fetchMock = vi.fn();
const user = userEvent.setup();

beforeEach(() => {
  stubBrowser({ reducedMotion: true });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  restoreBrowser();
});

const open = async (path = "/") => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <NewSite />
    </MemoryRouter>
  );
  if (path === "/") {
    await user.click(screen.getByRole("button", { name: "Ask about my work" }));
  }
};
const panel = () => screen.getByLabelText("Ask about Viphou");
const type = async (question: string) => {
  await user.type(screen.getByLabelText("Your question"), question);
  await user.click(screen.getByRole("button", { name: "Send" }));
};

/** A reply whose text the test sends when it wants to. */
const slowReply = () => {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(given) {
      controller = given;
    },
  });
  fetchMock.mockResolvedValueOnce(
    new Response(body, { headers: { "content-type": "text/plain" } })
  );
  const send = (text: string) =>
    act(async () => {
      controller.enqueue(new TextEncoder().encode(text));
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  const finish = () =>
    act(async () => {
      controller.close();
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  return { send, finish };
};
const reply = (text: string) =>
  fetchMock.mockResolvedValueOnce(
    new Response(text, { headers: { "content-type": "text/plain" } })
  );

describe("Ask panel", () => {
  it("answers a suggested question without calling the API", async () => {
    await open();
    await user.click(screen.getByRole("button", { name: starters[0] }));
    const answer = answers[starters[0]];
    expect(await screen.findByText(answer.text)).toBeTruthy();
    const card = within(panel()).getByRole("link", { name: /SmartNas 4.0/ });
    expect(card.getAttribute("href")).toBe("/project/smartnas");
    expect(screen.getByRole("button", { name: answer.next[0] })).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("opens with an answer from a case study's questions", async () => {
    await open("/project/filelog");
    expect(panel().hasAttribute("inert")).toBe(true);
    const question = "Was Filelog ever built?";
    await user.click(screen.getByRole("button", { name: question }));
    expect(panel().hasAttribute("inert")).toBe(false);
    expect(await screen.findByText(answers[question].text)).toBeTruthy();
  });

  it("streams a typed answer without showing CARDS or NEXT", async () => {
    await open();
    const { send, finish } = slowReply();
    await type("What did they study?");
    await send("I don’t know.\nCAR");
    expect(screen.getByText("I don’t know.")).toBeTruthy();
    await send("DS: filelog\nNEXT: How to reach them?");
    await finish();
    expect(panel().textContent).not.toMatch(/CARDS|NEXT/);
    expect(within(panel()).getByRole("link", { name: /Filelog/ })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "How to reach them?" })
    ).toBeTruthy();
  });

  it("sends the conversation so far", async () => {
    await open();
    reply("First answer.");
    await type("First?");
    await screen.findByText("First answer.");
    reply("Second answer.");
    await type("Second?");
    await screen.findByText("Second answer.");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages).toEqual([
      { role: "user", content: "First?" },
      { role: "assistant", content: "First answer." },
      { role: "user", content: "Second?" },
    ]);
  });

  it("shows HTML in an answer as plain text", async () => {
    await open();
    reply("<img src=x onerror=alert(1)> hi");
    await type("Hello?");
    expect(
      await screen.findByText("<img src=x onerror=alert(1)> hi")
    ).toBeTruthy();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it("drops a late answer after starting over", async () => {
    await open();
    const { send, finish } = slowReply();
    await type("Slow one?");
    await send("Late");
    await user.click(screen.getByRole("button", { name: "Start over" }));
    await send(" answer");
    await finish();
    expect(panel().textContent).not.toMatch(/Late|answer|Slow one/);
    expect(screen.getByText("Hey, ask away.")).toBeTruthy();
    reply("Fresh.");
    await type("Next one?");
    expect(await screen.findByText("Fresh.")).toBeTruthy();
  });

  it("drops a late answer after closing", async () => {
    await open();
    const { send, finish } = slowReply();
    await type("Slow one?");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await send("Late");
    await finish();
    await user.click(screen.getByRole("button", { name: "Ask about my work" }));
    expect(panel().textContent).not.toContain("Late");
    expect(screen.getByText("Hey, ask away.")).toBeTruthy();
  });

  it("falls back to a written answer, or offers the suggestions", async () => {
    await open();
    fetchMock.mockResolvedValue(new Response("{}", { status: 503 }));
    await type("What's their email address?");
    expect(
      await screen.findByText(answers["How can I contact Viphou?"].text)
    ).toBeTruthy();
    await type("Favourite colour?");
    expect(
      await screen.findByText(
        "I couldn’t get an answer just now. Try again, or pick one of these."
      )
    ).toBeTruthy();
    for (const starter of starters) {
      expect(screen.getByRole("button", { name: starter })).toBeTruthy();
    }
  });

  it("explains when there are too many questions", async () => {
    await open();
    fetchMock.mockResolvedValue(new Response("<html>", { status: 429 }));
    await type("Favourite colour?");
    expect(
      await screen.findByText(
        "That’s a lot of questions! Try again later, or email me instead."
      )
    ).toBeTruthy();
  });

  it("closes with Escape and returns focus to the button", async () => {
    await open();
    await waitFor(() =>
      expect(panel().contains(document.activeElement)).toBe(true)
    );
    await user.keyboard("{Escape}");
    expect(panel().hasAttribute("inert")).toBe(true);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Ask about my work" })
    );
  });

  it("keeps focus in the panel when a pressed suggestion goes away", async () => {
    await open();
    await user.click(screen.getByRole("button", { name: starters[0] }));
    const { text, next } = answers[starters[0]];
    await screen.findByText(text);
    expect(document.activeElement).toBe(screen.getByLabelText("Your question"));
    await user.click(screen.getByRole("button", { name: next[0] }));
    expect(document.activeElement).toBe(screen.getByLabelText("Your question"));
  });

  it("covers the page on a phone, without opening the keyboard", async () => {
    stubBrowser({ reducedMotion: true, narrow: true });
    await open();
    const page = () => document.querySelector("main")!.closest("[inert]");
    expect(page()).not.toBeNull();
    await user.click(screen.getByRole("button", { name: starters[0] }));
    expect(document.activeElement).toBe(panel());
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(page()).toBeNull();
  });

  it("leaves the page usable beside the panel on a wide screen", async () => {
    await open();
    expect(document.querySelector("main")!.closest("[inert]")).toBeNull();
  });
});
