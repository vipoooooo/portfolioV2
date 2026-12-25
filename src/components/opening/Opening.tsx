import React from "react";
import { Link } from "react-router-dom";
import { contact } from "../../data/portfolio.data";
import { wantsDay } from "../../theme/night";
import { media } from "../../theme/tokens";
import type { Box } from "../badge/sizes";
import { makeClick } from "../switch/sound";
import { FILES } from "../badge/downloads";
import { invite } from "../badge/invite";
import { bring, loadCode, OutdatedPage, partOf, savesData } from "../shared/files";
import { whenNear } from "../shared/whenNear";
import { PillLink } from "../site/ui";
import { takeCord } from "./cord";
import { isClosed, lightsOut, openCurtain } from "./curtain";
import { playOpening } from "./play";
import type { Opening as Scene } from "./scene";
import { SPILL } from "./spill";
import { Answer, Back, More, Others, Picture, Place, Room, SIDEWAYS, Tools, Words } from "./styles";

/** What covers the window: the Ask button below, and on a phone the bar above. */
const COVERED = {
  wide: { top: 0, bottom: 84 },
  narrow: { top: 74, bottom: 78 },
  // There the button is beside the card.
  sideways: { top: 74, bottom: 0 },
};
const coveredNow = () => {
  const fits = (query: string) => window.matchMedia(query.replace("@media ", "")).matches;
  return COVERED[fits(SIDEWAYS) ? "sideways" : fits(media.narrow) ? "narrow" : "wide"];
};

/**
 * The card turns over first, in milliseconds. Its choices only come after that:
 * the tap that turned it would press whatever comes to lie below the finger.
 */
export const TURNED = 400;
/** Nobody can have read the choices sooner than this after they came. */
export const CALM = 250;

/** The switch sounds this much louder than under a finger: it is all there is. */
const CLICK = 2.2;

/** Whoever still waits for the card after so many milliseconds is told who this is. */
export const LATE = 6500;
/** But if this much is here by then, the card gets a little longer: words that go at once are only a flash. */
const NEARLY = 0.6;
export const LATEST = 11_000;
/** A phone that takes the picture away so often has no room for it. */
const CRASHES = 3;

/** The first screen: a card that says who this is. It can be pulled and turned over. */
const Opening: React.FC = () => {
  const roomRef = React.useRef<HTMLDivElement | null>(null);
  const placeRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const backRef = React.useRef<HTMLDivElement | null>(null);
  const turnRef = React.useRef<HTMLButtonElement | null>(null);
  const sceneRef = React.useRef<Scene | null>(null);
  /** When the choices came. */
  const sinceRef = React.useRef(0);
  const [ready, setReady] = React.useState(false);
  /** `late`: the words are there until the card is. `plain`: only the words. */
  const [mode, setMode] = React.useState<"card" | "late" | "plain">("card");
  /** What can be done to get the card after all. */
  const [offer, setOffer] = React.useState<string | null>(null);
  /** Goes up with every new try, which needs a new canvas. */
  const [turn, setTurn] = React.useState(0);
  const wantedRef = React.useRef(false);
  const outdatedRef = React.useRef(false);
  const crashesRef = React.useRef(0);
  const failed = mode === "plain";
  const [box, setBox] = React.useState<Box | null>(null);
  /** Whether the card shows its back, with the choices on it. */
  const [open, setOpen] = React.useState(false);
  const [turned, setTurned] = React.useState(false);

  // The picture is as wide as the window, wherever the page puts this room.
  React.useLayoutEffect(() => {
    const [room, canvas] = [roomRef.current, canvasRef.current];
    if (!room || !canvas) return;
    const measure = () => {
      const { left, top, height } = room.getBoundingClientRect();
      const above = Math.max(top + window.scrollY, 0);
      // On a phone also over the edge of the first card, which lies above it.
      const tall = Math.max(above + height, document.documentElement.clientHeight);
      Object.assign(canvas.style, {
        left: `${-left}px`, top: `${-above}px`,
        width: `${document.documentElement.clientWidth}px`, height: `${tall * (1 + SPILL)}px`,
      });
    };
    measure();
    const sizing = new ResizeObserver(measure);
    sizing.observe(room);
    window.addEventListener("resize", measure);
    return () => {
      sizing.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [turn]);

  React.useEffect(() => {
    const room = roomRef.current;
    let gone = false;
    let stop = () => {};
    const cord = takeCord(placeRef.current);
    if (savesData() && !wantedRef.current) {
      if (isClosed()) lightsOut();
      openCurtain();
      cord.drop();
      setMode("plain");
      setOffer("Show my card");
      return;
    }
    let slow = setTimeout(() => {
      if (partOf(FILES) < NEARLY) return setMode("late");
      slow = setTimeout(() => setMode("late"), LATEST - LATE);
    }, LATE);
    const begin = () => {
      clearTimeout(slow);
      cord.drop();
      setMode("card");
    };
    const load = async (playing: boolean) => {
      // They come at the same time as the code that needs them.
      for (const name of FILES) void bring(name).catch(() => {});
      const [{ startOpening }, { loadFiles }, { makeSound }] = await loadCode(() =>
        Promise.all([import("./scene"), import("../badge/files"), import("../badge/sound")])
      );
      const files = await loadFiles();
      const [canvas, place] = [canvasRef.current, placeRef.current];
      if (gone || !canvas || !place) return null;
      const sound = makeSound();
      if (playing) sound.unlock();
      const scene = startOpening({
        canvas, place, sound, playing, ...files,
        night: !wantsDay(),
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        free: coveredNow,
        onWords: openCurtain,
        onTap: () => setOpen(true),
        onBox: setBox,
      });
      sceneRef.current = scene;
      setReady(true);
      stop = () => {
        scene.stop();
        sound.stop();
      };
      return scene;
    };
    const fail = (error: unknown) => {
      if (gone) return;
      clearTimeout(slow);
      cord.drop();
      outdatedRef.current = error instanceof OutdatedPage;
      setMode("plain");
      setOffer(/webgl/i.test(String(error)) ? null : "Try my card again");
    };
    // It does not bubble, so it is caught on its way down.
    const crash = () => {
      crashesRef.current += 1;
      setReady(false);
      setOpen(false);
      if (crashesRef.current < CRASHES) return setTurn((now) => now + 1);
      stop();
      stop = () => {};
      fail("crashed");
    };
    room?.addEventListener("webglcontextlost", crash, true);
    let leave = () => {};
    if (isClosed()) {
      // Heard where the browser allows sound without a press, and else not at all.
      const click = makeClick();
      click.unlock();
      const play = playOpening(() => load(true), () => click.runs && click.play("down", CLICK), begin);
      play.played.catch(fail);
      leave = () => {
        play.stop();
        click.stop();
      };
    } else
      leave = whenNear(room, () => {
        load(false)
          .then(async (scene) => {
            await scene?.ready;
            if (gone || !scene) return;
            begin();
            scene.begin();
          })
          .catch(fail);
      });
    return () => {
      gone = true;
      clearTimeout(slow);
      cord.letGo();
      room?.removeEventListener("webglcontextlost", crash, true);
      leave();
      stop();
      sceneRef.current = null;
    };
  }, [turn]);

  /** Someone wants the card after all. */
  const again = () => {
    if (outdatedRef.current) return window.location.reload();
    wantedRef.current = true;
    crashesRef.current = 0;
    setMode("late");
    setOffer(null);
    setTurn((now) => now + 1);
  };

  React.useEffect(() => {
    if (!ready) return;
    sceneRef.current?.turn(open);
    if (!open) return;
    const timer = setTimeout(() => setTurned(true), TURNED);
    const leave = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", leave);
    // Whoever scrolls on is done with it.
    const sight = new IntersectionObserver(([{ intersectionRatio }]) => intersectionRatio < 0.5 && setOpen(false), { threshold: 0.5 });
    if (roomRef.current) sight.observe(roomRef.current);
    return () => {
      clearTimeout(timer);
      sight.disconnect();
      window.removeEventListener("keydown", leave);
      setTurned(false);
    };
  }, [open, ready]);

  React.useEffect(() => {
    const back = backRef.current;
    if (!turned || !back) return;
    // The button is out of sight, and stays there after a tap on the card.
    const opener = document.activeElement === turnRef.current ? turnRef.current : null;
    back.focus({ preventScroll: true });
    sinceRef.current = performance.now();
    const away = (event: Event) => {
      if (!back.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("click", away);
    return () => {
      window.removeEventListener("click", away);
      // Not for those who went on to something else.
      if (document.activeElement === document.body) opener?.focus({ preventScroll: true });
    };
  }, [turned]);

  const at = () => {
    if (!box || !canvasRef.current) return undefined;
    const [left, top] = [canvasRef.current.offsetLeft, canvasRef.current.offsetTop];
    // Below the question that is printed there, above the line at the foot.
    return { left: box.x + left, top: box.y + top + box.height * 0.38, width: box.width, padding: `0 ${box.width * (box.width < 240 ? 0.07 : 0.15)}px` };
  };

  return (
    <Room ref={roomRef} data-intro="" data-plain={failed ? "" : undefined} data-late={mode === "late" ? "" : undefined}>
      <Words>
        <h1>Hi, I’m Viphou.</h1>
        <p>
          UXUI designer at ABA Bank.
        </p>
      </Words>
      <Tools>
        {mode !== "card" && <PillLink tone="dark" href={`mailto:${contact.email}`}>Get in touch</PillLink>}
        {failed && offer && <PillLink as="button" {...{ type: "button" }} onClick={again}>{offer}</PillLink>}
        {ready && mode === "card" && (
          <PillLink as="button" ref={turnRef as never} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
            Turn my card over
          </PillLink>
        )}
      </Tools>
      <Place ref={placeRef} />
      <Picture
        key={turn}
        ref={canvasRef}
        role="img"
        hidden={failed}
        aria-label="Viphou’s ID card on a cord: their name, their photo, and that they work at ABA Bank as a UXUI designer. It swings when it is pulled, and turns over when it is tapped"
      />
      {open && turned && box && (
        <Back
          ref={backRef} role="dialog" aria-label="Let’s talk" tabIndex={-1} style={at()}
          onClickCapture={(event) => {
            if (performance.now() - sinceRef.current > CALM) return;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <Answer href={`mailto:${contact.email}`}>Get in touch</Answer>
          <Answer data-quiet="" as={Link} {...{ to: "/play#badge" }} onClick={() => { invite(); setOpen(false); }}>
            Make your own card
          </Answer>
          <Others>
            <a href={contact.linkedin}>LinkedIn</a>
            <a href={contact.telegram}>Telegram</a>
            <button type="button" onClick={() => setOpen(false)}>Close</button>
          </Others>
        </Back>
      )}
      <More to="/#work" data-card-only="" aria-label="On to my work">
        <svg viewBox="0 0 24 24" width="22" aria-hidden="true">
          <path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </More>
    </Room>
  );
};

export default Opening;
