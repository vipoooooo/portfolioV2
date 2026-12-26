import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreBrowser, stubBrowser } from "../../test/browser";
import { isNight, setNight } from "../../theme/night";
import { theLever } from "./lever";
import LightSwitch from "./LightSwitch";

const click = vi.hoisted(() => ({ unlock: vi.fn(), play: vi.fn(), stop: vi.fn() }));
vi.mock("./sound", () => ({ makeClick: () => click }));

const button = () => screen.getByRole("switch", { name: "Viphou, light" });
const isOn = () => button().getAttribute("aria-checked");

beforeEach(() => {
  stubBrowser();
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  act(() => setNight(false));
  restoreBrowser();
});

describe("LightSwitch", () => {
  it("turns the light off and on again, with a click of its own each way", async () => {
    render(<LightSwitch>Viphou</LightSwitch>);
    expect(isOn()).toBe("true");
    expect(click.play).not.toHaveBeenCalled();
    await userEvent.click(button());
    await waitFor(() => expect(isOn()).toBe("false"));
    expect(isNight()).toBe(true);
    expect(click.play).toHaveBeenLastCalledWith("down");
    await userEvent.click(button());
    await waitFor(() => expect(isOn()).toBe("true"));
    expect(click.play).toHaveBeenLastCalledWith("up");
    expect(click.play).toHaveBeenCalledTimes(2);
  });

  it("turns with a click on the name", async () => {
    render(<LightSwitch>Viphou</LightSwitch>);
    await userEvent.click(screen.getByText("Viphou"));
    await waitFor(() => expect(isOn()).toBe("false"));
  });

  it("lets the opening turn it, for as long as it is there", async () => {
    const { unmount } = render(<LightSwitch>Viphou</LightSwitch>);
    act(() => theLever()!.flip());
    await waitFor(() => expect(isOn()).toBe("false"));
    unmount();
    expect(theLever()).toBeNull();
  });

  it.each(["{Enter}", " "])("works with the keyboard: %j", async (key) => {
    render(<LightSwitch>Viphou</LightSwitch>);
    await userEvent.tab();
    expect(document.activeElement).toBe(button());
    await userEvent.keyboard(key);
    await waitFor(() => expect(isOn()).toBe("false"));
  });

  it("can be dragged over, and a drag that stops early changes nothing", async () => {
    render(<LightSwitch>Viphou</LightSwitch>);
    // Every press with a finger ends in a click as well. jsdom has no pointer events.
    const send = (type: string, clientY: number) =>
      fireEvent(button(), new MouseEvent(type, { bubbles: true, clientY, detail: 1 }));
    const drag = (by: number) => {
      send("pointerdown", 10);
      send("pointermove", 10 + by);
      send("pointerup", 10 + by);
      send("click", 10 + by);
    };
    drag(9);
    await new Promise((done) => setTimeout(done, 300));
    expect(isOn()).toBe("true");
    drag(24);
    await waitFor(() => expect(isOn()).toBe("false"));
    await new Promise((done) => setTimeout(done, 300));
    expect(click.play).toHaveBeenCalledTimes(1);
  });

  it("is already down when it is night", () => {
    act(() => setNight(true));
    render(<LightSwitch>Viphou</LightSwitch>);
    expect(isOn()).toBe("false");
    expect(click.play).not.toHaveBeenCalled();
  });

  it("changes at once with reduced motion", () => {
    stubBrowser({ reducedMotion: true });
    render(<LightSwitch>Viphou</LightSwitch>);
    fireEvent.click(button());
    expect(isOn()).toBe("false");
  });
});
