import React from "react";
import Arriving from "../shared/Arriving";
import type { Spare } from "./gaze";
import { FILMS } from "./films";
import { BOOTH_LINK, copyLink } from "./link";
import { layoutFor, type LayoutName } from "./parts";
import type { PartName } from "./places";
import { saveStrip, type Saved } from "./save";
import { Card, Grip, Part, Slot, Spoken, Tools, Veil } from "./styles";
import { useFull } from "./useFull";
import { useBooth } from "./useBooth";
import { useTurns } from "./useTurns";
import { wordsFor, type Copied } from "./words";

/** Room around the machine, in pixels. */
const roomFor = (width: number): Spare =>
  layoutFor(width) === "tall" ? { above: 26, below: 26, aside: 16 } : { above: 40, below: 40, aside: 40 };

/** So long the machine says that the link was copied, in milliseconds. */
const COPIED_MS = 2600;

const LABEL =
  "A red wall with a photo booth in it: a dark glass between two flash lamps, a big steel button, a dial for the film, and a tray where the photos arrive";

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
  const [copied, setCopied] = React.useState<Copied>(null);

  // The card can grow only once there is something in it, so `fit` comes later.
  const fitRef = React.useRef(() => {});
  const { full, enter, leave, extraRef } = useFull({ slotRef, cardRef, onRoom: React.useCallback(() => fitRef.current(), []) });
  const isLarge = full || alone;
  const spare = (width: number) => {
    const [room, extra] = [roomFor(width), extraRef.current];
    return { above: room.above + extra.above, below: room.below + extra.below, aside: room.aside + extra.aside };
  };
  const save = async () => {
    const file = await fileRef.current?.catch(() => null);
    if (file) setSaved(await saveStrip(file));
  };
  const pressKey = () => {
    if (!isLarge) return enter();
    void copyLink().then((done) => setCopied(done ? "yes" : "no"));
  };
  const booth = useBooth({
    sectionRef, canvasRef, veilRef, spare, layout, first: alone,
    onSave: () => void save(), onAnew: () => setSaved(null), onKey: pressKey,
    onBadge: () => (alone ? exitRef.current?.click() : leave()),
  });
  const { boothRef, fileRef, phase, state, places, film, fit, say } = booth;
  React.useEffect(() => {
    fitRef.current = fit;
  }, [fit]);
  React.useEffect(() => {
    if (!copied) return;
    // A link that has to be read stays longer.
    const timer = setTimeout(() => setCopied(null), copied === "yes" ? COPIED_MS : 4 * COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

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

  const words = wordsFor({ ...booth, phase: state, saved, copied, link: BOOTH_LINK });
  const text = useTurns(words.sign);
  const isCopied = copied === "yes";
  React.useEffect(() => {
    say({ text, full: isLarge, copied: isCopied });
  }, [say, text, isLarge, isCopied]);

  const isKey = ({ key }: React.KeyboardEvent) => key === "Enter" || key === " ";
  /** What the keyboard uses lies over the part that it stands for. */
  const over = (part: PartName, control: React.ReactNode, round = false) => {
    const place = places?.[part];
    return place && (
      <Part key={part} data-round={round ? "" : undefined} style={{ left: place.x, top: place.y, width: place.width, height: place.height }}>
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
              aria-disabled={!["idle", "ready", "done"].includes(state)}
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
              {state === "done" ? "Take four more" : state === "ready" ? "Take them now" : "Take four photos"}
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
              <Grip onPointerDown={({ nativeEvent }) => boothRef.current?.grab(nativeEvent)} />
            </>
          ))}
          {["asking", "ready", "posing"].includes(state) &&
            over("stop", <button type="button" onClick={() => boothRef.current?.leave()}>Stop</button>)}
          {state === "done" &&
            over("save", <button type="button" onClick={() => boothRef.current?.save()}>Save the strip</button>)}
          {over("key", (
            <button type="button" data-expand="" onClick={pressKey}>
              {isLarge ? "Copy the link to this booth" : "Fill the screen"}
            </button>
          ))}
          {full && over("badge", <button type="button" onClick={leave}>Back to the page</button>)}
          {/* A whole new visit, so that the portfolio begins with its opening. */}
          {alone && over("badge", <a ref={exitRef} href="/">See my portfolio</a>)}
          {isLarge && ["asked", "lost", "never"].includes(phase) && (
            <Tools>
              {alone
                ? <a href="/">See my portfolio</a>
                : <button type="button" onClick={leave}>Back to the page</button>}
            </Tools>
          )}
          <Spoken role="status">{words.spoken}</Spoken>
        </Card>
      </Slot>
    </section>
  );
};

export default PhotoBooth;
