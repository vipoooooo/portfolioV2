import { beforeEach, expect, it, vi } from "vitest";

const { reach } = vi.hoisted(() => ({ reach: vi.fn() }));
vi.mock("./reach", () => ({ reach, farFrom: (section: { far: number }) => section.far }));

let keep: typeof import("./room").keep;
let makeRoom: typeof import("./room").makeRoom;
beforeEach(async () => {
  vi.resetModules();
  ({ keep, makeRoom } = await import("./room"));
  reach.mockReturnValue({ near: 350, far: 520, most: 3 });
});

/** Some pieces, each so far from the window. */
const stand = (all: Record<string, number>, busy: string[] = []) => {
  const gone: string[] = [];
  for (const [name, far] of Object.entries(all)) {
    const leave = keep({
      section: { far } as unknown as Element,
      busy: () => busy.includes(name),
      away: () => {
        gone.push(name);
        leave();
      },
    });
  }
  return gone;
};

it("puts nothing away while there is room", () => {
  const gone = stand({ card: 9000, bust: 8000, player: 7000 });
  makeRoom();
  expect(gone).toEqual([]);
});

it("makes room for the next one, and the farthest goes first", () => {
  const gone = stand({ bust: 700, card: 1300, player: 0 });
  makeRoom(1);
  expect(gone).toEqual(["card"]);
});

it("leaves what is close, and what someone is busy with", () => {
  const gone = stand({ card: 1300, bust: 700, player: 100, booth: 0, clock: 400 }, ["card"]);
  makeRoom(1);
  expect(gone).toEqual(["bust"]);
});
