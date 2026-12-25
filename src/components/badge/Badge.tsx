import React from "react";
import { saveStrip, toFile, type Saved } from "../booth/save";
import { whenNear } from "../shared/whenNear";
import { INKS, LONGEST, type Ink } from "./print";
import { onInvite, takeInvite } from "./invite";
import type { Boxes, startScene, State } from "./scene";
import type { Box } from "./sizes";
import { Inks, Over, Room, Spoken, Tools, Veil, Wall } from "./styles";
import { callName, wordsFor } from "./words";

const FIRST: State = {
  phase: "hang", host: true, name: "", count: 0, trouble: null, ink: "olive", signed: false, photographed: false,
};
const spot = ({ x, y, width, height }: Box) => ({ left: x, top: y, width, height });
/** Where the button to wipe the signature is: next to the word for it. */
const wipe = ({ x, y, width }: Box) => ({ left: x + width * 0.655, top: y - width * 0.008, width: width * 0.065, height: width * 0.065 });

/** An ID card on a cord. Visitors can make it theirs, and take it home. */
const Badge: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const veilRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const pickRef = React.useRef<HTMLInputElement | null>(null);
  const sceneRef = React.useRef<ReturnType<typeof startScene> | null>(null);
  /** The card as a file, made ahead of the press on save. Only in memory. */
  const fileRef = React.useRef<Promise<File> | null>(null);
  const [near, setNear] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [state, setState] = React.useState<State>(FIRST);
  const [boxes, setBoxes] = React.useState<Boxes | null>(null);
  const [saved, setSaved] = React.useState<Saved | null>(null);

  // It only loads for people who come near.
  React.useEffect(() => whenNear(sectionRef.current, () => setNear(true), true), []);

  React.useEffect(() => {
    if (!near) return;
    let gone = false;
    let stop = () => {};
    const start = async () => {
      const [{ startScene }, { loadFiles }, { makeSound }] = await Promise.all([
        import("./scene"),
        import("./files"),
        import("./sound"),
      ]);
      const files = await loadFiles();
      const [canvas, veil] = [canvasRef.current, veilRef.current];
      if (gone || !canvas || !veil) return;
      const sound = makeSound();
      const scene = startScene({
        canvas, veil, sound, ...files,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onState: setState,
        onBoxes: setBoxes,
        onPicture: (picture) => {
          setSaved(null);
          fileRef.current = toFile(picture, "visitor-card.png");
        },
      });
      sceneRef.current = scene;
      setReady(true);
      stop = () => {
        scene.stop();
        sound.stop();
      };
    };
    // Without WebGL or a connection the page simply goes on without it.
    start().catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      stop();
      sceneRef.current = null;
      fileRef.current = null;
    };
  }, [near]);

  // With a mouse there is a keyboard too, so the name can be typed at once.
  const start = state.phase === "edit" && !state.name && !state.trouble;
  React.useEffect(() => {
    if (start && window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      inputRef.current?.focus({ preventScroll: true });
  }, [start]);

  // Someone may come from the first screen to make one: then it is in their hand
  // as soon as they are here.
  React.useEffect(() => {
    if (!ready || !sectionRef.current) return;
    let here = false;
    const look = () => {
      if (here && takeInvite()) sceneRef.current?.begin();
    };
    const sight = new IntersectionObserver(([{ intersectionRatio }]) => {
      here = intersectionRatio >= 0.6;
      look();
    }, { threshold: 0.6 });
    sight.observe(sectionRef.current);
    const stop = onInvite(look);
    return () => {
      sight.disconnect();
      stop();
    };
  }, [ready]);

  if (failed) return null;

  const { phase, host, name, ink, signed, trouble, count } = state;
  const { title, text } = wordsFor({ phase, host, name, count, trouble, saved });
  const scene = () => sceneRef.current;
  const save = async () => {
    const file = await fileRef.current?.catch(() => null);
    if (file) setSaved(await saveStrip(file));
  };
  const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const [file] = event.target.files ?? [];
    // The same picture can be chosen again.
    event.target.value = "";
    if (file) scene()?.useFile(file);
  };
  const leave = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape" || phase === "hang") return;
    if (phase === "edit" || phase === "cutting") scene()?.done();
    else scene()?.leaveCamera();
  };
  const posing = phase === "posing";
  const editing = phase === "edit";
  const chooser = <button type="button" data-quiet onClick={() => pickRef.current?.click()}>Choose a picture</button>;

  return (
    <section ref={sectionRef} aria-labelledby="badge" onKeyDown={leave}>
      <Room data-card="">
        <Wall>
          <h2 id="badge" style={{ "--long": Math.max(title.length, 10) } as React.CSSProperties}>{title}</h2>
          <p>{text}</p>
        </Wall>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={host
            ? "Viphou’s ID card on a cord: their name, their photo, and that they work at ABA Bank as a UXUI designer. It swings when it is pulled"
            : `An ID card for ${callName(name) || "a visitor"}, on a cord`}
        />
        {ready && boxes && (editing || posing) && (
          <Over style={spot(boxes.photo)}>
            <button type="button" onClick={() => (posing ? scene()?.shoot() : scene()?.camera())}>
              {posing ? "Take the photo" : "Take your photo"}
            </button>
          </Over>
        )}
        {ready && boxes && editing && (
          <>
            <Over style={spot(boxes.sign)}>
              <div
                data-sign=""
                role="img"
                aria-label={signed ? "Your signature" : "A line to sign on, with a pointer or a finger"}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  inputRef.current?.blur();
                  scene()?.pen("down", event);
                }}
                onPointerMove={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  // Quick strokes have more dots than there are pictures.
                  const all = event.nativeEvent.getCoalescedEvents?.() ?? [];
                  for (const one of all.length ? all : [event]) scene()?.pen("move", one);
                }}
                onPointerUp={(event) => scene()?.pen("up", event)}
                onPointerCancel={(event) => scene()?.pen("up", event)}
              />
            </Over>
            <Over style={spot(boxes.name)}>
              <input
                ref={inputRef}
                value={name}
                maxLength={LONGEST}
                aria-label="Your name"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                onChange={({ target }) => scene()?.setName(target.value)}
                onFocus={() => scene()?.typing(true)}
                onBlur={() => scene()?.typing(false)}
                onKeyDown={({ key, currentTarget }) => key === "Enter" && currentTarget.blur()}
              />
            </Over>
            {signed && (
              <Over style={wipe(boxes.sign)}>
                <button type="button" data-clear="" aria-label="Wipe the signature" onClick={() => scene()?.clear()}>
                  <svg viewBox="0 0 16 16" width="60%" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </Over>
            )}
          </>
        )}
        <Veil ref={veilRef} />
        {ready && (
          <Tools>
            {phase === "hang" && host && <button type="button" onClick={() => scene()?.begin()}>Make your own</button>}
            {phase === "hang" && !host && (
              <>
                <button type="button" onClick={() => void save()}>Save your card</button>
                <button type="button" data-quiet onClick={() => scene()?.begin()}>Change it</button>
              </>
            )}
            {editing && !trouble && (
              <Inks role="radiogroup" aria-label="Colour of the print">
                {(Object.keys(INKS) as Ink[]).map((one) => (
                  <button
                    key={one}
                    type="button"
                    role="radio"
                    aria-checked={one === ink}
                    aria-label={one}
                    style={{ "--ink-dot": INKS[one].logo } as React.CSSProperties}
                    onClick={() => scene()?.setInk(one)}
                  />
                ))}
              </Inks>
            )}
            {posing && <button type="button" onClick={() => scene()?.shoot()}>Take the photo</button>}
            {((editing && trouble) || posing) && chooser}
            {editing && <button type="button" onClick={() => scene()?.done()}>Done</button>}
            {phase === "asking" && <button type="button" data-quiet onClick={() => scene()?.leaveCamera()}>Never mind</button>}
          </Tools>
        )}
        <input ref={pickRef} type="file" accept="image/*" hidden onChange={pick} />
        <Spoken role="status">{ready && phase !== "hang" ? text : saved === "saved" ? text : ""}</Spoken>
      </Room>
    </section>
  );
};

export default Badge;
