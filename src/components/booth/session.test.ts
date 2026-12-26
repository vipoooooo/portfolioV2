import { describe, expect, it } from "vitest";
import { SHOTS } from "./parts";
import { PRINT, Session, type News } from "./session";

/** Lets time pass as on a screen, and says when everything happened. */
const run = (session: Session, seconds: number) => {
  const happened: { news: News; at: number }[] = [];
  for (let i = 0; i < seconds * 60; i++)
    for (const news of session.step(1 / 60)) happened.push({ news, at: i / 60 });
  return happened;
};
const timesOf = (happened: { news: News; at: number }[], wanted: News) =>
  happened.filter(({ news }) => news === wanted).map(({ at }) => at);

describe("Session", () => {
  it("does nothing by itself", () => {
    const session = new Session();
    expect(run(session, 5)).toEqual([]);
    expect(session).toMatchObject({ phase: "idle", resting: true });
  });

  it.each([false, true])("counts, takes four photos and prints them (still: %s)", (still) => {
    const session = new Session(still);
    session.ask();
    expect(session.resting).toBe(true);
    session.start();
    const happened = run(session, 25);
    expect(timesOf(happened, "count")).toHaveLength(3 * SHOTS);
    expect(timesOf(happened, "shoot")).toHaveLength(SHOTS);
    // The last photo is not followed by the mirror again.
    expect(timesOf(happened, "thaw")).toHaveLength(SHOTS - 1);
    const [print] = timesOf(happened, "print");
    const landed = timesOf(happened, "land");
    expect(landed).toHaveLength(1);
    // The sign on the wall makes a promise.
    expect(Math.abs(landed[0] - print - PRINT)).toBeLessThan(0.1);
    expect(session).toMatchObject({ phase: "done", taken: 4, strip: 1, tilt: 1, focus: 1, live: 0, flash: 0 });
    expect(session.lamps).toEqual([1, 1, 1, 1]);
    expect(session.resting).toBe(true);
  });

  it("prints once, however uneven the pictures come", () => {
    for (let i = 0; i < 40; i++) {
      const session = new Session();
      session.start();
      let prints = 0;
      for (let at = 0; at < 22; at += 0.0171 + i * 0.00037) prints += session.step(0.0171 + i * 0.00037).filter((news) => news === "print").length;
      expect(prints).toBe(1);
    }
  });

  it("never flashes more than once in a second", () => {
    const session = new Session();
    session.start();
    const flashes = timesOf(run(session, 20), "shoot");
    for (let i = 1; i < flashes.length; i++) expect(flashes[i] - flashes[i - 1]).toBeGreaterThan(1);
  });

  it("flashes softly for people who asked for less motion", () => {
    const brightest = (still: boolean) => {
      const session = new Session(still);
      session.start();
      let most = 0;
      for (let i = 0; i < 300; i++) {
        session.step(1 / 60);
        most = Math.max(most, session.flash);
      }
      return most;
    };
    expect(brightest(true)).toBeLessThan(0.4);
    expect(brightest(false)).toBeGreaterThan(0.8);
  });

  it("can be stopped halfway, and comes to rest", () => {
    const session = new Session();
    session.start();
    run(session, 6);
    session.cancel();
    expect(run(session, 3)).toEqual([]);
    expect(session).toMatchObject({ phase: "idle", taken: 0, live: 0, focus: 0, strip: 0, resting: true });
  });

  it("prints again, and leaves what is in the tray alone", () => {
    const session = new Session();
    session.start();
    run(session, 25);
    session.ask();
    run(session, 2);
    expect(session).toMatchObject({ phase: "asking", focus: 0, resting: true });
    session.start();
    run(session, 25);
    expect(session).toMatchObject({ phase: "done", strip: 1, focus: 1 });
  });

  it("follows a finger from the camera to the tray, and goes on by itself", () => {
    const session = new Session();
    session.drag(0.3);
    session.step(1 / 60);
    expect(session.focus).toBe(0.3);
    session.go(1, 2);
    expect(session.stop).toBe(1);
    let most = 0;
    for (let i = 0; i < 120; i++) {
      session.step(1 / 60);
      most = Math.max(most, session.focus);
    }
    expect(session).toMatchObject({ focus: 1, resting: true });
    // It stops there, and does not swing past it.
    expect(most).toBeLessThan(1.02);
  });
});
