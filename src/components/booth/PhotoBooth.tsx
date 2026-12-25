import React from "react";
import { spokenFor, wordsFor as cabinWords } from "../cabin/words";
import { whenNear } from "../shared/whenNear";
import type { Spare } from "./gaze";
import { layoutFor, type LayoutName } from "./parts";
import Row, { type Choice } from "./Row";
import { saveStrip, type Saved } from "./save";
import { Card, Key, Part, Slot, Spoken, Tools, Veil } from "./styles";
import { useFull } from "./useFull";
import { useMachines } from "./useMachines";
import { wordsFor } from "./words";

/** Room for the row below, in pixels. */
const roomFor = (width: number): Spare =>
  layoutFor(width) === "tall" ? { above: 72, below: 72, aside: 14 } : { above: 68, below: 68, aside: 40 };

const LABELS = [
  "A red wall with a photo booth in it: a dark glass between two flash lamps, a big steel button, and a tray where the photos arrive",
  "A gold steel wall covered with photo prints, and a white cabin in it with a screen, a touch screen and a lit tray",
];
/** A finger has to go so far to the side to turn the machine, in pixels. */
const SWIPE = 56;

/** Two photo booths, back to back. One takes strips, the other one any print. */
const PhotoBooth: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const slotRef = React.useRef<HTMLDivElement | null>(null);
  const cardRef = React.useRef<HTMLDialogElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const veilRef = React.useRef<HTMLDivElement | null>(null);
  const [near, setNear] = React.useState(false);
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
    const file = await filesRef.current[at]?.catch(() => null);
    if (file) setSaved(await saveStrip(file));
  };
  const { runningRef, filesRef, failed, at, both, booth, cabin, place, touches, fit } = useMachines({
    canvasRef, veilRef, spare, layout: near ? layout : null, onSave: () => void save(), onAnew: () => setSaved(null),
  });
  React.useEffect(() => {
    fitRef.current = fit;
  }, [fit]);

  // It only loads for people who come near.
  React.useEffect(() => whenNear(sectionRef.current, () => setNear(true)), []);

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

  const free = [booth, cabin].every(({ phase }) => phase === "idle" || phase === "done");
  const turn = (way: 1 | -1) => {
    const running = runningRef.current;
    if (!running) return;
    running.sound.unlock();
    if (!running.hall.turn(1 - running.hall.at, way)) return;
    running.sound.play("roll");
    setSaved(null);
  };
  /** Where a finger went down, to see whether it moves to the side. */
  const swipeRef = React.useRef<{ x: number; y: number } | null>(null);

  if (failed) return null;

  const begin = () => (at ? runningRef.current?.cabin : runningRef.current?.booth)?.begin();
  const choose = (id: Choice["id"]) => {
    const running = runningRef.current;
    if (id === "retry" || id === "again") begin();
    if (id === "stop") running?.booth.leave();
    if (id === "change") running?.cabin?.change();
    if (id === "stick") running?.cabin?.stick();
    if (id === "save") void save();
  };
  const { phase, trouble } = at ? cabin : booth;
  const choices: Choice[] = [];
  if (phase === "idle" && trouble) choices.push({ id: "retry", label: "Try again" });
  if (!at && (phase === "asking" || phase === "posing")) choices.push({ id: "stop", label: "Stop", quiet: true });
  if (phase === "done")
    choices.push(
      ...(at
        ? [{ id: "change", label: "Change it", quiet: true }, { id: "stick", label: "Stick it up", quiet: true }] as const
        : [{ id: "again", label: "Take four more", quiet: true }] as const),
      { id: "save", label: at ? "Save it" : "Save the strip" }
    );
  const words = at ? cabinWords(cabin.phase, cabin.trouble, saved) : wordsFor(booth.phase, booth.taken, booth.trouble, saved);
  const spoken = (at && spokenFor(cabin.phase, cabin.taken)) || (words.title && `${words.title}. ${words.text}`);
  const isKey = ({ key }: React.KeyboardEvent) => key === "Enter" || key === " ";

  return (
    <section ref={sectionRef} aria-labelledby="photo-booth">
      <Slot ref={slotRef} data-card="">
        <Card
          ref={cardRef}
          open
          role={full ? undefined : "group"}
          aria-labelledby="photo-booth"
          data-machine={at}
          onPointerDown={(event) => {
            swipeRef.current = event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={(event) => {
            const from = swipeRef.current;
            swipeRef.current = null;
            if (!from) return;
            const [x, y] = [event.clientX - from.x, event.clientY - from.y];
            if (Math.abs(x) > SWIPE && Math.abs(x) > 2 * Math.abs(y)) turn(x > 0 ? 1 : -1);
          }}
        >
          <Spoken as="h2" id="photo-booth">Photo booth</Spoken>
          <canvas
            // A picture is made for one booth only.
            key={layout}
            ref={canvasRef}
            role="img"
            aria-label={LABELS[at]}
          />
          <Veil ref={veilRef} />
          {!at && place && (
            <Part style={{ left: place.x, top: place.y, width: place.width, height: place.height }}>
              <button
                type="button"
                aria-disabled={!free}
                onKeyDown={(event) => {
                  if (!isKey(event)) return;
                  event.preventDefault();
                  if (!event.repeat) runningRef.current?.booth.press();
                }}
                onKeyUp={(event) => {
                  if (!isKey(event)) return;
                  event.preventDefault();
                  runningRef.current?.booth.release();
                }}
                onBlur={() => runningRef.current?.booth.release(false)}
                // Screen readers click without any key.
                onClick={() => begin()}
              >
                Take four photos
              </button>
            </Part>
          )}
          {at === 1 && touches.map(({ id, label, on, off, x, y, width, height }) => (
            <Key
              key={id}
              type="button"
              aria-pressed={on}
              aria-disabled={off || undefined}
              style={{ left: x, top: y, width, height }}
              onPointerDown={() => !off && runningRef.current?.cabin?.hold(id)}
              onPointerUp={() => runningRef.current?.cabin?.hold(null)}
              onPointerLeave={() => runningRef.current?.cabin?.hold(null)}
              onPointerCancel={() => runningRef.current?.cabin?.hold(null)}
              onClick={() => runningRef.current?.cabin?.touch(id)}
            >
              {label}
            </Key>
          ))}
          <Tools>
            {both && (
              <button type="button" aria-label="Turn to the other booth" title="Turn to the other booth" aria-disabled={!free} onClick={() => turn(1)}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M10 2.8 15.6 6v7L10 16.2 4.4 13V6L10 2.8ZM4.4 6 10 9.2 15.6 6M10 9.2v7" />
                </svg>
              </button>
            )}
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
          <Row phase={phase} trouble={trouble} words={words} choices={choices} onChoose={choose} />
          <Spoken role="status">{spoken}</Spoken>
        </Card>
      </Slot>
    </section>
  );
};

export default PhotoBooth;
