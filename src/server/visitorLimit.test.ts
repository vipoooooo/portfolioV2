// @vitest-environment node
import { expect, it } from "vitest";
import { visitorLimit, visitorOf } from "./visitorLimit";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const limitAt = () => {
  const clock = { now: 0 };
  return { clock, allow: visitorLimit(() => clock.now) };
};
const count = (times: number, ask: () => boolean) =>
  Array.from({ length: times }, ask).filter(Boolean).length;

it("allows 10 questions a minute, then more once a minute has passed", () => {
  const { clock, allow } = limitAt();
  expect(count(100, () => allow("a"))).toBe(10);
  clock.now = MINUTE - 1;
  expect(allow("a")).toBe(false);
  clock.now = MINUTE;
  expect(allow("a")).toBe(true);
});

it("allows 40 questions a day, however slowly they are asked", () => {
  const { clock, allow } = limitAt();
  const patient = () => {
    clock.now += 10 * MINUTE;
    return allow("a");
  };
  expect(count(100, patient)).toBe(40);
  clock.now = 24 * HOUR + 10 * MINUTE;
  expect(allow("a")).toBe(true);
});

it("does not punish other visitors", () => {
  const { allow } = limitAt();
  count(100, () => allow("spammer"));
  expect(allow("someone else")).toBe(true);
});

it("allows 30 questions a minute from everyone together", () => {
  const { clock, allow } = limitAt();
  let visitor = 0;
  expect(count(1_000, () => allow(`bot ${visitor++}`))).toBe(30);
  // Being turned away in the crowd doesn't use up someone's own share.
  expect(count(50, () => allow("person"))).toBe(0);
  clock.now = MINUTE;
  expect(count(50, () => allow("person"))).toBe(10);
});

it("remembers at most 5,000 visitors, forgetting the quietest first", () => {
  const { clock, allow } = limitAt();
  const later = (visitor: string) => {
    clock.now += 3_000;
    return allow(visitor);
  };
  while (later("spammer") || clock.now < 10 * MINUTE);
  for (let i = 0; i < 20_000; i++) {
    later(`visitor ${i}`);
    if (i % 1_000 === 0) expect(allow("spammer")).toBe(false);
  }
  expect(allow.size()).toBe(5_000);
});

it.each([
  ["203.0.113.7", "203.0.113.7"],
  // One home or attacker owns a whole IPv6 /64, so it counts as one visitor.
  ["2001:db8:1:2:aaaa::1", "2001:db8:1:2"],
  ["2001:db8:1:2:bbbb:1:2:3", "2001:db8:1:2"],
  ["2001:0db8:0001:0002::9", "2001:db8:1:2"],
  ["2001:db8::1", "2001:db8:0:0"],
  ["::ffff:203.0.113.7", "203.0.113.7"],
])("recognises a visitor by address: %s", (address, expected) => {
  const headers = new Headers({ "x-vercel-forwarded-for": address });
  expect(visitorOf(headers)).toBe(expected);
});

it("treats everyone without an address as one visitor", () => {
  expect(visitorOf(new Headers())).toBe("unknown");
});
