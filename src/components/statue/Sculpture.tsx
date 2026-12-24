import React from "react";
import styled from "@emotion/styled";
import { Link, useNavigate } from "react-router-dom";
import { getProject } from "../../data/portfolio.data";
import { color, ease, font, media, radius } from "../../theme/tokens";
import type { Aim, startScene, Status, Tag, Tool } from "./scene";
import {
  BallIcon, FeatherIcon, HammerIcon, HandIcon, MoonIcon, ResetIcon, ShakeIcon, SoundIcon,
} from "./icons";
import { canShake, listenForShakes } from "./shaking";
import { makeSound } from "./sound";

const Section = styled.section`
  margin-bottom: 40px;
`;

const Card = styled.div`
  position: relative;
  container-type: inline-size;
  height: clamp(460px, 66vh, 700px);
  overflow: hidden;
  border-radius: ${radius.tile}px;
  background: ${color.base};

  canvas {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    cursor: crosshair;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  &:has(canvas:focus-visible) {
    outline: 2px solid ${color.focus};
    outline-offset: 2px;
  }

  canvas[data-tool="feather"] {
    cursor: default;
  }

  canvas[data-tool="hand"] {
    cursor: grab;
  }

  canvas[data-link] {
    cursor: pointer;
  }

  canvas[data-held] {
    cursor: grabbing;
  }
`;

/** A shade darker than the wall, so that it stays behind the plaster. */
const WALL_PAINT = "#d3cdc0";

/** Lettering on the back wall: the statue and its pieces pass in front. */
const Wall = styled.div`
  position: absolute;
  inset: 0;
  padding: clamp(20px, 3cqw, 32px) clamp(20px, 3.4cqw, 40px);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;

  h2 {
    font: 600 clamp(40px, 16cqw, 180px) / 1 ${font.text};
    letter-spacing: -0.05em;
    white-space: nowrap;
    color: ${WALL_PAINT};
  }

  p {
    /* Stays left of the head. */
    max-width: min(200px, 27cqw);
    margin-top: 12px;
    font-size: 15px;
    line-height: 22px;
    color: ${color.muted};
  }

  /* On phones there is no room beside the head, so it goes above it. */
  @container (max-width: 430px) {
    h2 {
      font-size: min(15cqw, 52px);
    }

    p {
      max-width: none;
      margin-top: 8px;
    }
  }

  @container (max-width: 320px) {
    padding-top: 16px;

    p {
      margin-top: 6px;
      font-size: 13px;
      line-height: 18px;
    }
  }
`;

/** For people who cannot see the pieces. */
const Spoken = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

/** Fills up around the aim while the ball is held. */
const Ring = styled.svg`
  position: absolute;
  left: 0;
  top: 0;
  width: 72px;
  height: 72px;
  margin: -36px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s ${ease.out};

  &[data-on] {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Says what a button does, right above it. */
const Tip = styled.span`
  position: absolute;
  left: 0;
  bottom: 68px;
  padding: 9px 12px;
  border-radius: 10px;
  font: 500 13px/18px ${font.text};
  white-space: nowrap;
  background: ${color.ink};
  color: ${color.page};
  pointer-events: none;

  @media (prefers-reduced-motion: no-preference) {
    transform-origin: 50% 100%;
    animation: tip-in 0.15s ${ease.out};
  }

  @keyframes tip-in {
    from {
      opacity: 0;
      scale: 0.96;
    }
  }
`;

/** One quiet row: what is in the hand on the left, the room on the right. */
const Controls = styled.div`
  position: absolute;
  inset: auto 12px 16px;
  display: flex;
  justify-content: center;
  gap: 8px;
  pointer-events: none;
  transition: opacity 0.2s ease;

  > * {
    pointer-events: auto;
  }

  /* Out of the way of the ball while it is held. */
  svg[data-on] ~ & {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Group = styled.div`
  /* Up to eight fit next to each other, on the smallest phone too. */
  --wide: clamp(28px, (100cqw - 48px) / 8, 44px);
  display: flex;
  height: 44px;
  padding: 4px;
  border-radius: 22px;
  background: ${color.page};

  label,
  button {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--wide);
    height: 36px;
    border-radius: 18px;
    color: ${color.muted};
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  label:has(:checked),
  button[data-on] {
    background: ${color.baseHover};
    color: ${color.ink};
  }

  button:disabled {
    cursor: default;
    opacity: 0.4;
  }

  ${media.hover} {
    label:hover,
    button:not(:disabled):hover {
      color: ${color.ink};
    }
  }

  label:has(:focus-visible),
  button:focus-visible {
    outline: 2px solid ${color.focus};
    outline-offset: 2px;
  }

  /* The whole height of the row can be tapped. */
  button::after {
    content: "";
    position: absolute;
    inset: -4px 0;
  }

  input {
    position: absolute;
    inset: -4px 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) {
    label,
    button {
      transition: none;
    }
  }
`;

/** Says which project a block opens. It sits right above the block. */
const ProjectTag = styled(Link)`
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  font: 600 14px/1 ${font.text};
  white-space: nowrap;
  background: ${color.ink};
  color: ${color.page};
  /* The mouse opens the block itself. */
  pointer-events: none;

  &[data-tapped] {
    height: 44px;
    border-radius: 22px;
    pointer-events: auto;
  }

  @media (prefers-reduced-motion: no-preference) {
    transform-origin: 50% 100%;
    animation: tag-in 0.2s ${ease.out};
  }

  @keyframes tag-in {
    from {
      opacity: 0;
      scale: 0.9;
    }
  }
`;

/** Each tool, and what it does to the bust. */
const TOOLS: { value: Tool; name: string; does: string; icon: React.ReactNode }[] = [
  { value: "hammer", name: "Hammer", does: "Hit the bust", icon: <HammerIcon /> },
  { value: "ball", name: "Bowling ball", does: "Throw the ball at the bust", icon: <BallIcon /> },
  { value: "feather", name: "Feather", does: "Tickle the bust", icon: <FeatherIcon /> },
  { value: "hand", name: "Hand", does: "Hit the bust", icon: <HandIcon /> },
];

/** What the tooltips say about the tools. */
const TIPS = {
  hammer: "Hammer: hit what you point at",
  ball: "Bowling ball: hold, aim, let go",
  feather: "Feather: tickle me, nothing breaks",
  hand: "Hand: pick up or join pieces",
  reset: "Put me back together",
};
/** How long a tooltip stays after a tap, in milliseconds. */
const TAPPED = 2200;

/** From calm green to red, as the throw gets harder. */
const heat = (power: number) => `hsl(${Math.round(150 - 145 * power)} 62% 42%)`;

const MUTED = "sculpture-muted";
/** Private windows may not remember anything. */
const readMuted = () => {
  try {
    return localStorage.getItem(MUTED) === "1";
  } catch {
    return false;
  }
};
const keepMuted = (muted: boolean) => {
  try {
    localStorage.setItem(MUTED, muted ? "1" : "0");
  } catch {
    // It is only forgotten.
  }
};

/** Blows softer than this do not shake the picture. */
const SHAKE_FROM = 0.55;

const shake = (element: HTMLElement, strength: number) =>
  element.animate(
    {
      transform: [0, 1, -0.45, 0.2, 0].map(
        (part) => `translateY(${part * 5 * strength}px)`
      ),
    },
    { duration: 220, easing: "ease" }
  );

/** A plaster bust in a room of its own, with a hammer to break it. */
const Sculpture: React.FC = () => {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const sceneRef = React.useRef<ReturnType<typeof startScene> | null>(null);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [tool, setTool] = React.useState<Tool>("hammer");
  const [{ parts, spilled }, setStatus] = React.useState<Status>({
    parts: 1,
    spilled: false,
  });
  const [tip, setTip] = React.useState<{ of: keyof typeof TIPS | "moon" | "shake" | "sound"; x: number } | null>(null);
  const tipTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(tipTimer.current), []);
  const ringRef = React.useRef<SVGSVGElement | null>(null);
  /** Written straight to the page, because it changes with every frame. */
  const showAim = React.useCallback((aim: Aim | null) => {
    const ring = ringRef.current;
    if (!ring) return;
    ring.toggleAttribute("data-on", !!aim);
    if (!aim) return;
    ring.style.transform = `translate(${aim.x}px, ${aim.y}px) scale(${1 - 0.14 * aim.power})`;
    ring.style.color = heat(aim.power);
    ring.style.setProperty("--left", String(100 * (1 - aim.power)));
  }, []);
  const [moon, setMoon] = React.useState(false);
  const [shaky, setShaky] = React.useState(false);
  const quietRef = React.useRef<(() => void) | null>(null);
  const [tag, setTag] = React.useState<Tag | null>(null);
  const [muted, setMuted] = React.useState(readMuted);
  const soundRef = React.useRef<ReturnType<typeof makeSound> | null>(null);
  const navigate = useNavigate();
  const goRef = React.useRef(navigate);
  React.useEffect(() => {
    goRef.current = navigate;
  }, [navigate]);

  React.useEffect(() => {
    let gone = false;
    const start = async () => {
      // The 3D code, the physics and the models only load for people who come
      // near this part of the page.
      const [{ startScene }, { loadModel }] = await Promise.all([
        import("./scene"),
        import("./model"),
      ]);
      const model = await loadModel();
      const canvas = canvasRef.current;
      if (gone || !canvas) return;
      soundRef.current = makeSound(readMuted());
      sceneRef.current = startScene({
        canvas,
        model,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        sound: soundRef.current,
        onStatus: setStatus,
        onTag: setTag,
        onAim: showAim,
        onOpen: (project) => goRef.current(`/project/${project}`),
        onKnock: (strength) => {
          if (strength > SHAKE_FROM) shake(canvas, strength);
        },
      });
      setReady(true);
    };
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        observer.disconnect();
        // Without WebGL or a connection the page simply goes on without it.
        start().catch(() => !gone && setFailed(true));
      },
      { rootMargin: "700px 0px" }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => {
      gone = true;
      quietRef.current?.();
      quietRef.current = null;
      observer.disconnect();
      sceneRef.current?.stop();
      sceneRef.current = null;
      soundRef.current?.stop();
      soundRef.current = null;
    };
  }, [showAim]);

  if (failed) return null;

  const choose = (next: Tool) => {
    setTool(next);
    sceneRef.current?.setTool(next);
  };
  // They change with what the button would do next.
  const tips = {
    ...TIPS,
    moon: moon ? "Back to Earth's gravity" : "Moon gravity: things fall slower",
    shake: shaky ? "Stop knocking me over" : "Tap, then shake your phone",
    sound: muted ? "Turn sound on" : "Turn sound off",
  };
  /** Shows what a button does, for a mouse, the keyboard, or after a tap. */
  const tipFor = (of: keyof typeof tips) => {
    const show = (element: HTMLElement) => {
      clearTimeout(tipTimer.current);
      const row = element.closest("[data-row]")!.getBoundingClientRect();
      const { left, width } = element.getBoundingClientRect();
      setTip({ of, x: left + width / 2 - row.left });
    };
    const hide = () => {
      clearTimeout(tipTimer.current);
      setTip(null);
    };
    return {
      onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") show(event.currentTarget);
      },
      onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") hide();
      },
      onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") return;
        show(event.currentTarget);
        tipTimer.current = setTimeout(() => setTip(null), TAPPED);
      },
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        if (event.target.matches(":focus-visible")) show(event.currentTarget);
      },
      onBlur: hide,
    };
  };
  const toggleMoon = () => {
    setMoon(!moon);
    sceneRef.current?.setMoon(!moon);
  };
  const toggleShake = async () => {
    if (quietRef.current) {
      quietRef.current();
      quietRef.current = null;
      setShaky(false);
      return;
    }
    const quiet = await listenForShakes((push) => sceneRef.current?.shake(push));
    // The page may be gone by the time the phone has asked.
    if (!canvasRef.current) quiet?.();
    else {
      quietRef.current = quiet;
      setShaky(!!quiet);
    }
  };
  const toggleSound = () => {
    setMuted(!muted);
    keepMuted(!muted);
    soundRef.current?.mute(!muted);
  };

  return (
    <Section ref={sectionRef} aria-labelledby="sculpture">
      <Card data-row="">
        <Wall>
          <h2 id="sculpture">Go on, hit me</h2>
          <p>
            {parts === 1
              ? "That is 50 kilos of plaster. Swing the hammer, or pick me up and drop me."
              : "Now fix me. With the hand, hold a piece next to where it broke off."}
          </p>
        </Wall>
        <canvas
          ref={canvasRef}
          data-tool={tool}
          role="button"
          tabIndex={0}
          aria-label={`${TOOLS.find(({ value }) => value === tool)?.does}. A plaster bust of Viphou`}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            // The ball is held for as long as the key is.
            if (!event.repeat) sceneRef.current?.strike();
          }}
          onKeyUp={(event) => {
            if (event.key === "Enter" || event.key === " ") sceneRef.current?.release(true);
          }}
          onBlur={() => sceneRef.current?.release(false)}
        />
        <Spoken role="status">
          {parts === 1 ? "In one piece" : `In ${parts} pieces`}
          {spilled && ". Five small blocks fell out of the head"}
        </Spoken>
        {tag && (
          <ProjectTag
            key={tag.project}
            to={`/project/${tag.project}`}
            tabIndex={-1}
            data-tapped={tag.tapped || undefined}
            style={{
              transform: `translate(clamp(8px, ${tag.x}px - 50%, 100cqw - 100% - 8px), ${tag.y}px) translateY(-100%)`,
            }}
          >
            See {getProject(tag.project)?.name}
          </ProjectTag>
        )}
        <Ring ref={ringRef} viewBox="0 0 72 72" fill="none" aria-hidden="true" data-testid="aim">
          <circle cx="36" cy="36" r="28" stroke={color.page} strokeWidth="9" />
          <circle
            cx="36"
            cy="36"
            r="28"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100 200"
            transform="rotate(-90 36 36)"
            style={{ strokeDashoffset: "var(--left, 100)" }}
          />
          <circle cx="36" cy="36" r="4" fill="currentColor" stroke={color.page} strokeWidth="2" />
        </Ring>
        {tip && (
          <Tip
            key={tip.of}
            role="tooltip"
            style={{
              translate: `clamp(8px, ${tip.x}px - 50%, 100cqw - 100% - 8px)`,
            }}
          >
            {tips[tip.of]}
          </Tip>
        )}
        <Controls>
          <Group role="radiogroup" aria-label="Tool">
            {TOOLS.map(({ value, name, icon }) => (
              <label key={value} {...tipFor(value)}>
                <input
                  type="radio"
                  name="sculpture-tool"
                  aria-label={name}
                  value={value}
                  checked={tool === value}
                  disabled={!ready}
                  onChange={() => choose(value)}
                />
                {icon}
              </label>
            ))}
          </Group>
          <Group>
            <button
              type="button"
              aria-label="Put me back together"
              {...tipFor("reset")}
              disabled={!ready}
              onClick={() => sceneRef.current?.mend()}
            >
              <ResetIcon />
            </button>
            <button
              type="button"
              aria-label="Moon gravity"
              aria-pressed={moon}
              {...tipFor("moon")}
              data-on={moon || undefined}
              disabled={!ready}
              onClick={toggleMoon}
            >
              <MoonIcon />
            </button>
            {canShake() && (
              <button
                type="button"
                aria-label="Shake the phone to knock it over"
                {...tipFor("shake")}
                aria-pressed={shaky}
                data-on={shaky || undefined}
                disabled={!ready}
                onClick={toggleShake}
              >
                <ShakeIcon />
              </button>
            )}
            <button
              type="button"
              aria-label="Sound"
              aria-pressed={!muted}
              {...tipFor("sound")}
              onClick={toggleSound}
            >
              <SoundIcon muted={muted} />
            </button>
          </Group>
        </Controls>
      </Card>
    </Section>
  );
};

export default Sculpture;
