import { expect, it } from "vitest";
import { answers } from "../data/answers.data";
import { localAnswer } from "./localAnswer";

it("answers contact, project and coding questions, and returns undefined for others", () => {
  expect(localAnswer("what's their EMAIL?")).toBe(
    answers["How can I contact Viphou?"]
  );
  expect(localAnswer("tell me about filelog")).toBe(
    answers["What problem does Filelog solve?"]
  );
  expect(localAnswer("Is Viphou a developer?")).toBe(
    answers["Does Viphou code too?"]
  );
  expect(localAnswer("What is the capital of France?")).toBeUndefined();
});
