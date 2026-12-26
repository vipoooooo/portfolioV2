import React from "react";
import Arriving from "../shared/Arriving";
import type { Spare } from "./gaze";
import Choose from "./Choose";
import { FILMS } from "./films";
import { layoutFor, type LayoutName } from "./parts";
import type { PartName } from "./places";
import { nameFor, saveStrips, type Saved } from "./save";
import { Card, Grip, Part, Slot, Spoken, Tools, Veil } from "./styles";
import { useFull } from "./useFull";
import { useBooth } from "./useBooth";
import { useTurns } from "./useTurns";
import { wordsFor } from "./words";

/** Room around the machine, in pixels. On phones the arrow in the corner fits above it. */
const roomFor = (width: number, alone: boolean): Spare =>
  layoutFor(width) === "tall" ? { above: alone ? 26 : 40, below: 26, aside: 16 } : { above: 40, below: 40, aside: 40 };

const LABEL =
  "A red wall with a photo booth in it: a dark glass between two flash lamps, a big steel button, a dial for the film, and a tray where the photos arrive";

/**
 * Two quick taps on the dial are two films. Safari takes them for a double tap,
 * and tells nobody of the second one, unless the first is claimed.
 * React only listens passively, and that cannot claim anything.
 */
const claimTaps = (grip: HTMLElement | null) => {
  const claim = (event: TouchEvent) => event.preventDefault();
  grip?.addEventListener("touchstart", claim, { passive: false });
  return () => grip?.removeEventListener("touchstart", claim);
};

interface Props {
  /** It is a page of its own, and not one of the pieces on Play. */
  alone?: boolean;
}

/** A photo booth that takes strips of four, on a film that visitors choose. */
const PhotoBooth: React.FC<Props> = ({ alone = false }) => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const slotRef = React.useRef<HTMLDivElement | null>(null);
  const cardRef = React.useRef<HTMLDialogElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const veilRef = React.useRef<HTMLDivElement | null>(null);
  const exitRef = React.useRef<HTMLAnchorElement | null>(null);
  const [layout, setLayout] = React.useState<LayoutName | null>(null);
  const [saved, setSaved] = React.useState<Saved | null>(null);

  // The card can grow only once there is something in it, so `fit` comes later.
  const fitRef = React.useRef(() => {});
  const { full, enter, leave, extraRef } = useFull({ slotRef, cardRef, onRoom: React.useCallback(() => fitRef.current(), []) });
  const spare = (width: number) => {
    const [room, extra] = [roomFor(width, alone), extraRef.current];
    return { above: room.above + extra.above, below: room.below + extra.below, aside: room.aside + extra.aside };
  };
  const save = async (slots: number[]) => {
    const made = await Promise.all(slots.map((slot) => filesRef.current.get(slot)?.catch(() => null)));
    const files = made.flatMap((file) => file ?? []).map((file, i, { length }) => new File([file], nameFor(i, length), { type: file.type }));
    if (files.length) setSaved(await saveStrips(files));
  };
  const booth = useBooth({
    sectionRef, canvasRef, veilRef, spare, layout, alone,
    onSave: (slots) => void save(slots), onAnew: () => setSaved(null),
    onMaker: () => exitRef.current?.click(),
  });
  const { boothRef, filesRef, strips, stop, phase, state, places, held, film, fit, say } = booth;
  React.useEffect(() => {
    fitRef.current = fit;
  }, [fit]);

  // A phone that is turned gets the other booth. The place on the page counts,
  // so that nothing is loaded anew when the card fills the window.
  React.useLayoutEffect(() => {
    const [slot, card] = [slotRef.current, cardRef.current];
    if (!slot || !card) return;
    const measure = () => {
      setLayout(layoutFor(slot.clientWidth || window.innerWidth));
      fitRef.current();
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(slot);
    sizes.observe(card);
    return () => sizes.disconnect();
  }, []);

  const words = wordsFor({ ...booth, phase: state, saved });
  const text = useTurns(words.sign);
  React.useEffect(() => {
    say({ text, full });
  }, [say, text, full]);

  const act = full ? "Back to the page" : "Fill the screen";
  const isKey = ({ key }: React.KeyboardEvent) => key === "Enter" || key === " ";
  /** What the keyboard uses lies over the part that it stands for. */
  const over = (part: PartName | "strips", control: React.ReactNode, round = false) => {
    const place = places?.[part];
    return place && (
      <Part key={part} inert={held !== null} data-round={round ? "" : undefined} style={{ left: place.x, top: place.y, width: place.width, height: place.height }}>
        {control}
      </Part>
    );
  };

  return (
    <section ref={sectionRef} aria-labelledby="photo-booth">
      <Slot ref={slotRef} data-card="" data-alone={alone ? "" : undefined}>
        <Card
          ref={cardRef}
          open
          role={full ? undefined : "group"}
          aria-labelledby="photo-booth"
        >
          <Spoken as={alone ? "h1" : "h2"} id="photo-booth">Photo booth</Spoken>
          <Arriving piece="booth" phase={phase} files={booth.files} again={booth.again} />
          <canvas
            // A picture is made for one booth only.
            key={`${layout}${booth.turn}`}
            ref={canvasRef}
            role="img"
            aria-label={LABEL}
          />
          <Veil ref={veilRef} />
          {over("button", (
            <button
              type="button"
              aria-disabled={state === "printing"}
              onKeyDown={(event) => {
                if (!isKey(event)) return;
                event.preventDefault();
                if (!event.repeat) boothRef.current?.press();
              }}
              onKeyUp={(event) => {
                if (!isKey(event)) return;
                event.preventDefault();
                boothRef.current?.release();
              }}
              onBlur={() => boothRef.current?.release(false)}
              // Screen readers click without any key.
              onClick={() => boothRef.current?.begin()}
            >
              {state === "asking" || state === "posing" ? "Stop" : state === "ready" ? "Take them now" : strips ? "Take four more" : "Take four photos"}
            </button>
          ), true)}
          {over("dial", (
            <>
              <input
                type="range"
                aria-label="Film"
                min={0}
                max={FILMS.length - 1}
                value={film}
                aria-valuetext={`${FILMS[film].name}. ${FILMS[film].text}`}
                onChange={({ target }) => boothRef.current?.setFilm(Number(target.value))}
              />
              <Grip ref={claimTaps} onPointerDown={({ nativeEvent }) => boothRef.current?.grab(nativeEvent)} />
            </>
          ))}
          {over("strips", <button type="button" onClick={() => boothRef.current?.lift()}>{strips > 1 ? "Look at your strips" : "Look at your strip"}</button>)}
          {places?.strips && over("save", (
            <button type="button" onClick={() => boothRef.current?.saveKey()}>
              {strips > 1 ? "Choose which strips to save" : "Save the strip"}
            </button>
          ))}
          {over("look", (
            <button type="button" onClick={() => boothRef.current?.lookAway()}>
              {stop === 1 ? "Back to the camera" : "Look into the tray"}
            </button>
          ))}
          {/* A whole new visit, so that the portfolio begins with its opening. */}
          {alone && over("maker", <a ref={exitRef} href="/">Manufactured by Viphou. See my portfolio</a>)}
          {/* The way out, for when there is no machine. */}
          {alone && ["asked", "lost", "never"].includes(phase) && <Tools><a href="/">See my portfolio</a></Tools>}
          {!alone && !held && (
            <Tools>
              <button type="button" data-expand="" aria-label={act} title={act} onClick={full ? leave : enter}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d={full ? "M5 5l10 10M15 5 5 15" : "M11.5 4H16v4.5M16 4l-5 5M8.5 16H4v-4.5M4 16l5-5"} />
                </svg>
              </button>
            </Tools>
          )}
          <Choose
            held={held}
            onToggle={(slot) => boothRef.current?.toggle(slot)}
            onSave={() => boothRef.current?.save()}
            onClose={() => boothRef.current?.putBack()}
          />
          <Spoken role="status">{words.spoken}</Spoken>
        </Card>
      </Slot>
    </section>
  );
};

export default PhotoBooth;
