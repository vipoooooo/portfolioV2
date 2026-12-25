import React from "react";
import Arriving from "../shared/Arriving";
import type { Spare } from "./gaze";
import { layoutFor, type LayoutName } from "./parts";
import Row, { type Choice } from "./Row";
import { saveStrip, type Saved } from "./save";
import { Card, Part, Slot, Spoken, Tools, Veil } from "./styles";
import { useFull } from "./useFull";
import { useBooth } from "./useBooth";
import { wordsFor } from "./words";

/** Room for the row below, in pixels. */
const roomFor = (width: number): Spare =>
  layoutFor(width) === "tall" ? { above: 72, below: 72, aside: 14 } : { above: 68, below: 68, aside: 40 };

const LABEL =
  "A red wall with a photo booth in it: a dark glass between two flash lamps, a big steel button, and a tray where the photos arrive";

/** A photo booth that takes strips of four, in black and white. */
const PhotoBooth: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const slotRef = React.useRef<HTMLDivElement | null>(null);
  const cardRef = React.useRef<HTMLDialogElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const veilRef = React.useRef<HTMLDivElement | null>(null);
  const [layout, setLayout] = React.useState<LayoutName | null>(null);
  const [saved, setSaved] = React.useState<Saved | null>(null);

  // The card can grow only once there is something in it, so `fit` comes later.
  const fitRef = React.useRef(() => {});
  const { full, enter, leave, extraRef } = useFull({ slotRef, cardRef, onRoom: React.useCallback(() => fitRef.current(), []) });
  const spare = (width: number) => {
    const [room, extra] = [roomFor(width), extraRef.current];
    return { above: room.above + extra.above, below: room.below + extra.below, aside: room.aside + extra.aside };
  };
  const save = async () => {
    const file = await fileRef.current?.catch(() => null);
    if (file) setSaved(await saveStrip(file));
  };
  const booth = useBooth({
    sectionRef, canvasRef, veilRef, spare, layout, onSave: () => void save(), onAnew: () => setSaved(null),
  });
  const { boothRef, fileRef, state, taken, trouble, place, fit } = booth;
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

  const choose = (id: Choice["id"]) => {
    if (id === "retry" || id === "again") boothRef.current?.begin();
    if (id === "stop") boothRef.current?.leave();
    if (id === "save") void save();
  };
  const choices: Choice[] = [];
  if (state === "idle" && trouble) choices.push({ id: "retry", label: "Try again" });
  if (state === "asking" || state === "posing") choices.push({ id: "stop", label: "Stop", quiet: true });
  if (state === "done") choices.push({ id: "again", label: "Take four more", quiet: true }, { id: "save", label: "Save the strip" });
  const words = wordsFor(state, taken, trouble, saved);
  const spoken = words.title && `${words.title}. ${words.text}`;
  const isKey = ({ key }: React.KeyboardEvent) => key === "Enter" || key === " ";

  return (
    <section ref={sectionRef} aria-labelledby="photo-booth">
      <Slot ref={slotRef} data-card="">
        <Card
          ref={cardRef}
          open
          role={full ? undefined : "group"}
          aria-labelledby="photo-booth"
        >
          <Spoken as="h2" id="photo-booth">Photo booth</Spoken>
          <Arriving piece="booth" phase={booth.phase} files={booth.files} again={booth.again} />
          <canvas
            // A picture is made for one booth only.
            key={`${layout}${booth.turn}`}
            ref={canvasRef}
            role="img"
            aria-label={LABEL}
          />
          <Veil ref={veilRef} />
          {place && (
            <Part style={{ left: place.x, top: place.y, width: place.width, height: place.height }}>
              <button
                type="button"
                aria-disabled={state !== "idle" && state !== "done"}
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
                Take four photos
              </button>
            </Part>
          )}
          <Tools>
            <button
              type="button" data-expand=""
              aria-label={full ? "Back to the page" : "Fill the screen"} title={full ? "Back to the page" : "Fill the screen"}
              onClick={full ? leave : enter}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d={full ? "M5 5l10 10M15 5 5 15" : "M11.5 4H16v4.5M16 4l-5 5M8.5 16H4v-4.5M4 16l5-5"} />
              </svg>
            </button>
          </Tools>
          <Row phase={state} words={words} choices={choices} onChoose={choose} />
          <Spoken role="status">{spoken}</Spoken>
        </Card>
      </Slot>
    </section>
  );
};

export default PhotoBooth;
