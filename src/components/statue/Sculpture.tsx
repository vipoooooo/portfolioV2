import React from "react";
import styled from "@emotion/styled";
import { color, ease, font, media, radius } from "../../theme/tokens";
import type { startScene, Tool } from "./scene";
import { NARROW } from "./layout";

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
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }

  canvas[data-tool="hand"] {
    cursor: grab;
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

/** Lies over the whole picture, but only its buttons catch the pointer. */
const Controls = styled.div`
  position: absolute;
  inset: 16px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 8px;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }

  /* Three in a row do not fit on a phone: mending gets a row of its own. */
  @container (max-width: ${NARROW}px) {
    flex-wrap: wrap;
    align-content: flex-end;
  }
`;

const Button = styled.button`
  height: 44px;
  padding: 0 18px;
  border-radius: 22px;
  font: 600 14px/1 ${font.text};
  background: ${color.page};
  color: ${color.ink};
  transition: transform 0.22s ${ease.out}, background-color 0.2s ease,
    color 0.2s ease;

  &:disabled {
    cursor: default;
    color: ${color.muted};
  }

  ${media.hover} {
    &:not(:disabled):hover {
      background: ${color.baseHover};
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    &:not(:disabled):active {
      transform: scale(0.96);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Tools = styled.fieldset`
  display: flex;
  height: 44px;
  margin: 0;
  padding: 4px;
  border: 0;
  border-radius: 22px;
  background: ${color.page};

  label {
    position: relative;
    display: grid;
    place-items: center;
    padding: 0 16px;
    border-radius: 18px;
    font: 600 14px/1 ${font.text};
    color: ${color.muted};
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  label:has(:checked) {
    background: ${color.baseHover};
    color: ${color.ink};
  }

  label:has(:focus-visible) {
    outline: 2px solid ${color.focus};
    outline-offset: 2px;
  }

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) {
    label {
      transition: none;
    }
  }
`;

const TOOLS: { value: Tool; name: string }[] = [
  { value: "hammer", name: "Hammer" },
  { value: "hand", name: "Hand" },
];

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
  const [parts, setParts] = React.useState(1);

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
      sceneRef.current = startScene({
        canvas,
        model,
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onStatus: (status) => setParts(status.parts),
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
      observer.disconnect();
      sceneRef.current?.stop();
      sceneRef.current = null;
    };
  }, []);

  if (failed) return null;

  const choose = (next: Tool) => {
    setTool(next);
    sceneRef.current?.setTool(next);
  };

  return (
    <Section ref={sectionRef} aria-labelledby="sculpture">
      <Card>
        <Wall>
          <h2 id="sculpture">Go on, hit me</h2>
          <p>
            That is 50 kilos of plaster. Swing the hammer, or pick me up and
            drop me.
          </p>
        </Wall>
        <canvas
          ref={canvasRef}
          data-tool={tool}
          role="img"
          aria-label="Plaster bust of Viphou, with a hammer beside it"
        />
        <Spoken role="status">
          {parts === 1 ? "In one piece" : `In ${parts} pieces`}
        </Spoken>
        <Controls>
          <Tools>
            {TOOLS.map(({ value, name }) => (
              <label key={value}>
                <input
                  type="radio"
                  name="sculpture-tool"
                  value={value}
                  checked={tool === value}
                  disabled={!ready}
                  onChange={() => choose(value)}
                />
                {name}
              </label>
            ))}
          </Tools>
          <Button
            type="button"
            disabled={!ready}
            onClick={() => sceneRef.current?.strike()}
          >
            Hit it
          </Button>
          <Button
            type="button"
            disabled={!ready || parts === 1}
            onClick={() => sceneRef.current?.mend()}
          >
            Put me back together
          </Button>
        </Controls>
      </Card>
    </Section>
  );
};

export default Sculpture;
