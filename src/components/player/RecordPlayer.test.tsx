import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { records } from "../../data/records.data";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import RecordPlayer from "./RecordPlayer";
import { MemoryRouter } from "react-router-dom";
import NowPlaying from "./NowPlaying";
import type { Pointed, Status } from "./scene";
import { endSession } from "./session";

interface Parts {
  still: boolean;
  onStatus: (status: Status) => void;
  onPoint: (pointed: Pointed | null) => void;
  onVolume: (volume: number) => void;
}
const { startScene, controls, stopSound } = vi.hoisted(() => {
  const controls = {
    toggle: vi.fn(), choose: vi.fn(), skip: vi.fn(), setSpeed: vi.fn(), setVolume: vi.fn(),
    browse: vi.fn(), look: vi.fn(), leaveRow: vi.fn(), hearAt: vi.fn(), stop: vi.fn(),
  };
  return { controls, stopSound: vi.fn(), startScene: vi.fn((parts: Parts) => (void parts, controls)) };
});
const loadFiles = vi.hoisted(() => vi.fn());
vi.mock("./scene", () => ({ startScene }));
vi.mock("./model", () => ({ loadFiles }));
vi.mock("./sound", () => ({ makeSound: () => ({ stop: stopSound }) }));

let near: () => void;
let see: (isIntersecting: boolean) => void;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 30))));
const arrive = async () => {
  act(() => near());
  await settle();
};
const prepare = (reducedMotion = false, narrow = false) => {
  stubBrowser({ reducedMotion, narrow });
  vi.stubGlobal("IntersectionObserver", class {
    constructor(
      callback: (entries: { isIntersecting: boolean }[]) => void,
      options?: { rootMargin: string }
    ) {
      if (options?.rootMargin) near = () => callback([{ isIntersecting: true }]);
      else see = (isIntersecting) => callback([{ isIntersecting }]);
    }
    observe() {}
    disconnect() {}
  });
};
const parts = () => startScene.mock.lastCall![0];
const say = (status: Partial<Status>) =>
  act(() => parts().onStatus({ record: null, on: false, speed: 33, failed: false, browsing: null, ...status }));
const show = (thing: Pointed["thing"]) => act(() => parts().onPoint({ thing, x: 10, y: 10 }));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const [first, second] = records;

beforeEach(() => {
  prepare();
  startScene.mockClear();
  stopSound.mockClear();
  Object.values(controls).forEach((control) => control.mockClear());
  loadFiles.mockReset().mockResolvedValue({});
});
afterEach(() => {
  cleanup();
  endSession();
  restoreBrowser();
  records[0] = first;
});

describe("RecordPlayer", () => {
  it("loads only when someone gets near, and falls silent with the page", async () => {
    const { unmount } = render(<RecordPlayer />);
    await settle();
    expect(loadFiles).not.toHaveBeenCalled();
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    expect(parts().still).toBe(false);
    unmount();
    expect(controls.stop).toHaveBeenCalledOnce();
    expect(stopSound).toHaveBeenCalledOnce();
  });

  it("keeps still for people who asked for less motion", async () => {
    prepare(true);
    render(<RecordPlayer />);
    await arrive();
    expect(parts().still).toBe(true);
  });

  it("keeps its place when it does not come, and tries again", async () => {
    loadFiles.mockRejectedValueOnce(new Error("offline"));
    render(<RecordPlayer />);
    await arrive();
    expect(startScene).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await arrive();
    expect(startScene).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("names what is on, and links to the full song", async () => {
    records[0] = { ...first, title: "A song", artist: "A band", link: "https://music.apple.com/x" };
    render(<RecordPlayer />);
    await arrive();
    expect(screen.queryByRole("link")).toBeNull();
    // What to do, and then what is on, is written on the wall under its title.
    const wall = screen.getByRole("heading", { name: "On repeat" }).parentElement!;
    expect(wall.textContent).toContain("Songs I keep coming back to");
    say({ record: 0, on: true });
    expect(wall.textContent).toContain("A songA band");
    expect(screen.getByRole("status").textContent).toBe("Playing: A song, A band");
    expect(screen.getByRole("link").getAttribute("href")).toBe("https://music.apple.com/x");
    say({ record: 0, failed: true });
    expect(screen.getByText("This preview is not available right now.")).toBeTruthy();
    expect(screen.getByRole("link")).toBeTruthy();
  });

  it("explains each part that is pointed at", async () => {
    render(<RecordPlayer />);
    await arrive();
    const tip = () => screen.getByRole("tooltip").textContent;
    show({ kind: "sleeve", record: 1 });
    expect(tip()).toBe(`${second.title}, ${second.artist}`);
    show({ kind: "start" });
    expect(tip()).toBe("Play the first record");
    say({ record: 1, on: true });
    expect(tip()).toBe("Pause");
    show({ kind: "sleeve", record: 1 });
    expect(tip()).toBe("Put it back");
    show({ kind: "next" });
    expect(tip()).toBe(`Next: ${records[2 % records.length].title}`);
    show({ kind: "back" });
    expect(tip()).toBe(`Back to ${first.title}`);
    show({ kind: "crate" });
    expect(tip()).toBe("Look through all the records");
    show({ kind: "fader" });
    act(() => parts().onVolume(0.35));
    expect(tip()).toBe("Volume 35%");
    act(() => parts().onPoint(null));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("can be worked with the keyboard alone, around the end of the crate", async () => {
    const user = userEvent.setup();
    render(<RecordPlayer />);
    await arrive();
    const press = async (name: string) => {
      button(name).focus();
      await user.keyboard("{Enter}");
    };
    await user.tab();
    expect(document.activeElement).toBe(button("Previous"));
    await press("Next");
    expect(controls.skip).toHaveBeenLastCalledWith(1);
    say({ record: 0, on: true });
    await press("Previous");
    expect(controls.skip).toHaveBeenLastCalledWith(-1);
    await press("Pause");
    expect(controls.toggle).toHaveBeenCalledOnce();
    await press("Speed 33");
    expect(controls.setSpeed).toHaveBeenCalledWith(45);
  });

  describe("with all the records lined up", () => {
    const scrollTo = vi.fn();
    const open = async (status: Partial<Status> = {}) => {
      render(<RecordPlayer />);
      await arrive();
      button("Browse").focus();
      say({ browsing: 0, ...status });
      return within(screen.getByRole("dialog", { name: "All the records" }));
    };
    beforeEach(() => {
      scrollTo.mockClear();
      Object.assign(Element.prototype, { scrollTo, setPointerCapture: () => {} });
    });

    it("names the one in the middle and plays it", async () => {
      const user = userEvent.setup();
      const row = await open();
      expect(row.getByText(first.title)).toBeTruthy();
      const cover = row.getByRole("button", { name: `Play ${first.title}, ${first.artist}` });
      expect(document.activeElement).toBe(cover);

      // The others come to the middle first.
      await user.click(row.getByRole("button", { name: `Show ${second.title}, ${second.artist}` }));
      expect(scrollTo).toHaveBeenCalledOnce();
      expect(controls.leaveRow).not.toHaveBeenCalled();
      const track = row.getByRole("list");
      track.scrollLeft = scrollTo.mock.lastCall![0].left;
      fireEvent.scroll(track);
      expect(controls.look).toHaveBeenLastCalledWith(1);
      expect(row.getByText(second.title)).toBeTruthy();
      await user.click(row.getByRole("button", { name: "Play" }));
      expect(controls.leaveRow).toHaveBeenLastCalledWith(1);
    });

    it("goes away with Escape, the cross or a click beside it, and gives the focus back", async () => {
      const user = userEvent.setup();
      const row = await open({ record: 0, on: true });
      expect(row.getByRole("button", { name: "Playing now" })).toBeTruthy();
      await user.keyboard("{ArrowRight}");
      expect(scrollTo).toHaveBeenCalledOnce();
      await user.keyboard("{Escape}");
      await user.click(row.getByRole("button", { name: "Close" }));
      await user.click(row.getByRole("list"));
      expect(controls.leaveRow.mock.calls).toEqual([[undefined], [undefined], [undefined]]);
      row.getByRole("button", { name: "Close" }).focus();
      say({ browsing: null });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(button("Browse"));
    });

    it("can be dragged with a mouse, which is not a click", async () => {
      const row = await open();
      const track = row.getByRole("list");
      const mouse = (type: string, clientX: number) =>
        fireEvent(track, Object.assign(
          new MouseEvent(type, { bubbles: true, button: 0, clientX }),
          { pointerType: "mouse", pointerId: 1 }
        ));
      mouse("pointerdown", 100);
      mouse("pointermove", 74);
      expect(track.scrollLeft).toBe(26);
      mouse("pointerup", 74);
      fireEvent.click(track);
      expect(scrollTo).toHaveBeenCalledOnce();
      expect(scrollTo.mock.lastCall![0].left).toBeGreaterThan(0);
      expect(controls.leaveRow).not.toHaveBeenCalled();
    });
  });

  it("plays on when its page is left, and is the same player on return", async () => {
    const user = userEvent.setup();
    const site = (onPlay: boolean) => (
      <MemoryRouter>
        {onPlay && <RecordPlayer />}
        <NowPlaying />
      </MemoryRouter>
    );
    const { rerender, container, unmount } = render(site(true));
    await arrive();
    say({ record: 0, on: true });
    const canvas = container.querySelector("canvas");
    expect(screen.queryByRole("group", { name: "Now playing" })).toBeNull();

    rerender(site(false));
    expect(controls.stop).not.toHaveBeenCalled();
    expect(stopSound).not.toHaveBeenCalled();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/play#on-repeat");
    await user.click(button("Pause"));
    expect(controls.toggle).toHaveBeenCalledOnce();

    rerender(site(true));
    await settle();
    expect(container.querySelector("canvas")).toBe(canvas);
    expect(startScene).toHaveBeenCalledOnce();
    expect(screen.queryByRole("group", { name: "Now playing" })).toBeNull();

    rerender(site(false));
    await user.click(button("Stop the music"));
    expect(stopSound).toHaveBeenCalledOnce();
    expect(screen.queryByRole("group", { name: "Now playing" })).toBeNull();
    unmount();
  });

  it("keeps the song at hand while the player is scrolled out of view", async () => {
    render(<><RecordPlayer /><NowPlaying /></>, { wrapper: MemoryRouter });
    await arrive();
    const bar = () => screen.queryByRole("group", { name: "Now playing" });
    act(() => see(false));
    expect(bar()).toBeNull();
    say({ record: 0, on: true });
    act(() => see(true));
    expect(bar()).toBeNull();
    act(() => see(false));
    expect(bar()).not.toBeNull();
    // Paused from the bar, it can be played on from there too.
    say({ record: 0, on: false });
    expect(bar()).not.toBeNull();
    act(() => see(true));
    expect(bar()).toBeNull();
  });

  it("ends when it is not playing, or the whole site is left", async () => {
    const site = (onPlay: boolean) => (
      <MemoryRouter>
        {onPlay && <RecordPlayer />}
        <NowPlaying />
      </MemoryRouter>
    );
    const { rerender, unmount } = render(site(true));
    await arrive();
    say({ record: 0, on: true });
    rerender(site(false));
    unmount();
    expect(stopSound).toHaveBeenCalledOnce();
  });

  it("is only a disc on a small screen, until it is tapped", async () => {
    prepare(false, true);
    const user = userEvent.setup();
    const site = (onPlay: boolean) => (
      <MemoryRouter>
        {onPlay && <RecordPlayer />}
        <NowPlaying />
        <p>Elsewhere</p>
      </MemoryRouter>
    );
    const { rerender } = render(site(true));
    await arrive();
    say({ record: 0, on: true });
    rerender(site(false));
    const bar = screen.getByRole("group", { name: "Now playing" });
    expect(bar.dataset.expanded).toBeUndefined();

    await user.click(button(/Show the song/));
    expect(bar.dataset.expanded).toBe("");
    expect(screen.getByRole("link", { name: /Back to the record player/ })).toBeTruthy();

    await user.click(screen.getByText("Elsewhere"));
    expect(bar.dataset.expanded).toBeUndefined();
  });
});
