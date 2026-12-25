import React from "react";
import { whenNear } from "../shared/whenNear";
import styled from "@emotion/styled";
import { color, ease, font, media, radius } from "../../theme/tokens";
import { makeCode } from "./code";
import { copyText } from "./copy";
import { FIRST, KNOBS, nameOf, RANGES, SOUNDS, TITLES, titleOf, type Design, type KnobName, type SoundName } from "./design";
import { layoutFor, type LayoutName } from "./panel";
import type { Place, Places, Pointed, startScene } from "./scene";

const Card = styled.div`
  position: relative;
  container-type: inline-size;
  height: clamp(500px, 68vh, 720px);
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.base};

  ${media.narrow} {
    height: clamp(560px, 74vh, 700px);
  }

  canvas {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  canvas:is([data-over="button"], [data-over="key"], [data-over="paper"]) {
    cursor: pointer;
  }

  canvas[data-over="knob"] {
    cursor: grab;
  }

  canvas[data-over="knob"][data-held] {
    cursor: grabbing;
  }
`;

/** Lettering on the back wall. The paper comes up beside it. */
const Wall = styled.h2`
  position: absolute;
  inset: 0 0 auto;
  padding: clamp(20px, 3cqw, 32px) clamp(20px, 3.4cqw, 40px);
  font: 600 min(8.3cqw, 130px) / 1 ${font.text};
  letter-spacing: -0.05em;
  white-space: nowrap;
  color: ${color.wall};
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;

  /* On phones the paper comes up below it. */
  @container (max-width: 539px) {
    font-size: 13.6cqw;
  }
`;

const Row = styled.div`
  position: absolute;
  inset: auto clamp(20px, 3.4cqw, 40px) 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 44px;
  font-size: 15px;
  line-height: 22px;
  color: ${color.muted};
  pointer-events: none;

  b {
    display: block;
    font-weight: 600;
    color: ${color.ink};
  }

  button {
    flex: none;
    height: 44px;
    padding: 0 18px;
    border-radius: 22px;
    font: 600 15px/1 ${font.text};
    background: ${color.page};
    color: ${color.ink};
    cursor: pointer;
    pointer-events: auto;
    transition: background-color 0.2s ease;
  }

  ${media.hover} {
    button:hover {
      background: ${color.baseHover};
    }
  }

  button:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 2px;
  }

  /* Leaves the machine its room. */
  @container (max-width: 539px) {
    p span {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
`;

const Tip = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  padding: 9px 12px;
  border-radius: 10px;
  font: 500 13px/18px ${font.text};
  white-space: nowrap;
  background: ${color.ink};
  color: ${color.page};
  pointer-events: none;

  @media (prefers-reduced-motion: no-preference) {
    transform-origin: 50% 100%;
    animation: machine-tip 0.15s ${ease.out};
  }

  &[data-below] {
    transform-origin: 50% 0;
  }

  @keyframes machine-tip {
    from {
      opacity: 0;
      scale: 0.96;
    }
  }
`;

/**
 * The same controls for the keyboard and for screen readers. They lie over the
 * parts in the picture, and only show a line around the one that is in use.
 */
const Part = styled.span`
  position: absolute;
  translate: -50% -50%;
  border-radius: 14px;
  pointer-events: none;

  &:has(:focus-visible) {
    outline: 2px solid ${color.focus};
    outline-offset: 4px;
  }

  > * {
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
  }
`;

const Spoken = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

/** Room for the lettering above and the row below, in pixels. */
const spare = (width: number) =>
  layoutFor(width) === "tall"
    ? { above: 104, paper: 84, below: 88, aside: 14 }
    : { above: Math.min(width * 0.083, 130) + 44, paper: 16, below: 74, aside: 40 };

/** How long a tip stays after a tap, and how long it says "Copied", in milliseconds. */
const TAPPED = 1800;
const COPIED = 2400;

type Copied = "no" | "yes" | "failed";
const ROWS: Record<Copied, { title: string; text: string; button: string }> = {
  no: { title: "Turn the knobs, then press it", text: "Take the button with you when it feels right.", button: "Copy the code" },
  yes: { title: "It’s on your clipboard", text: "Paste it into any page. It needs nothing else.", button: "Copied" },
  failed: { title: "Your browser said no", text: "It does not allow copying here.", button: "Try again" },
};

const boxOf = ({ x, y, width, height }: Place) => ({ left: x, top: y, width, height });

/** A machine that makes a button: how it looks, moves and sounds. */
const ButtonMachine: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const sceneRef = React.useRef<ReturnType<typeof startScene> | null>(null);
  const [near, setNear] = React.useState(false);
  const [layout, setLayout] = React.useState<LayoutName | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [design, setDesign] = React.useState(FIRST);
  const designRef = React.useRef<Design>(FIRST);
  const [places, setPlaces] = React.useState<Places | null>(null);
  const [pointed, setPointed] = React.useState<Pointed | null>(null);
  const [copied, setCopied] = React.useState<Copied>("no");
  const timers = React.useRef<{ tip?: ReturnType<typeof setTimeout>; copied?: ReturnType<typeof setTimeout> }>({});

  // It only loads for people who come near.
  React.useEffect(() => {
    const leave = whenNear(sectionRef.current, () => setNear(true));
    const running = timers.current;
    return () => {
      leave();
      clearTimeout(running.tip);
      clearTimeout(running.copied);
    };
  }, []);

  // A phone that is turned gets the other machine.
  React.useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const measure = () => setLayout(layoutFor(card.clientWidth || window.innerWidth));
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(card);
    return () => sizes.disconnect();
  }, []);

  const take = React.useCallback(async () => {
    const done = await copyText(makeCode(designRef.current));
    if (done) sceneRef.current?.take();
    setPointed(null);
    setCopied(done ? "yes" : "failed");
    clearTimeout(timers.current.copied);
    timers.current.copied = setTimeout(() => setCopied("no"), COPIED);
  }, []);

  React.useEffect(() => {
    if (!near || !layout) return;
    let gone = false;
    let stop = () => {};
    const start = async () => {
      const [{ startScene }, { loadFiles }, { makeSound }] = await Promise.all([
        import("./scene"),
        import("./model"),
        import("./sound"),
      ]);
      const files = await loadFiles(layout);
      // The lettering on the machine is drawn with the site's own typefaces.
      await Promise.all(
        ['500 24px "Funnel Display"', "500 24px Inter", "600 24px Inter"].map((face) => document.fonts?.load(face))
      ).catch(() => {});
      const canvas = canvasRef.current;
      if (gone || !canvas) return;
      const sound = makeSound();
      const scene = startScene({
        canvas, files, layout, sound, spare,
        design: designRef.current,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onDesign: (next) => {
          designRef.current = next;
          setDesign(next);
        },
        onPoint: setPointed,
        onPlaces: setPlaces,
        onTake: () => void take(),
      });
      sceneRef.current = scene;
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
      setPlaces(null);
    };
  }, [near, layout, take]);

  if (failed) return null;

  const { title, text, button } = ROWS[copied];
  const knobAt = (knob: KnobName, at: Place) => (
    <Part key={knob} style={boxOf(at)}>
      <input
        type="range"
        aria-label={TITLES[knob]}
        aria-valuetext={nameOf(design, knob)}
        min={RANGES[knob].from}
        max={RANGES[knob].to}
        step={knob === "round" || knob === "bounce" ? 0.05 : 1}
        value={design[knob]}
        onChange={(event) => sceneRef.current?.set(knob, Number(event.target.value))}
      />
    </Part>
  );
  const keyAt = (sound: SoundName, at: Place) => (
    <Part key={sound} style={boxOf(at)}>
      <input
        type="radio"
        name="button-sound"
        aria-label={titleOf(sound)}
        checked={design.sound === sound}
        onChange={() => sceneRef.current?.choose(sound)}
      />
    </Part>
  );

  return (
    <section ref={sectionRef} aria-labelledby="button-machine">
      <Card ref={cardRef}>
        <Wall id="button-machine">Make a button</Wall>
        <canvas
          // A picture is made for one machine only.
          key={layout}
          ref={canvasRef}
          role="img"
          aria-label="A white machine with a big button, four knobs, four sound keys, a screen and a printer"
          onPointerUp={(event) => {
            clearTimeout(timers.current.tip);
            // A finger does not hover, so the tip goes away by itself.
            if (event.pointerType !== "mouse") timers.current.tip = setTimeout(() => setPointed(null), TAPPED);
          }}
        />
        {places && (
          <div role="group" aria-label="Button machine">
            <Part style={boxOf(places.button)}>
              <button
                type="button"
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  if (!event.repeat) sceneRef.current?.press();
                }}
                onKeyUp={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  sceneRef.current?.release();
                }}
                onBlur={() => sceneRef.current?.release(false)}
                // Screen readers click without any key.
                onClick={() => {
                  sceneRef.current?.press();
                  sceneRef.current?.release();
                }}
              >
                Press me
              </button>
            </Part>
            {KNOBS.map((knob) => knobAt(knob, places[knob]))}
            <div role="radiogroup" aria-label={TITLES.sound}>
              {SOUNDS.map((sound) => keyAt(sound, places[sound]))}
            </div>
          </div>
        )}
        <Row>
          <p>
            <b>{title}</b>
            <span>{text}</span>
          </p>
          <button type="button" onClick={() => void take()}>{button}</button>
        </Row>
        <Spoken role="status">{copied === "no" ? "" : `${title}. ${text}`}</Spoken>
        {pointed && (
          <Tip
            key={JSON.stringify(pointed.thing)}
            role="tooltip"
            data-below={pointed.below || undefined}
            style={{
              translate: `clamp(8px, ${pointed.x}px - 50%, 100cqw - 100% - 8px) ${
                pointed.below ? `${pointed.y}px` : `max(8px, ${pointed.y}px - 100% - 8px)`
              }`,
            }}
          >
            {pointed.thing.kind === "paper" ? "Take it: copies the code" : "Drag up or down"}
          </Tip>
        )}
      </Card>
    </section>
  );
};

export default ButtonMachine;
