import React from "react";
import { Link } from "react-router-dom";
import { contact } from "../../data/portfolio.data";
import { wantsDay } from "../../theme/night";
import { media } from "../../theme/tokens";
import type { Box } from "../badge/sizes";
import { makeClick } from "../switch/sound";
import { FILES } from "../badge/downloads";
import { invite } from "../badge/invite";
import { bring, loadCode, OutdatedPage, savesData } from "../shared/files";
import { whenNear } from "../shared/whenNear";
import { PillLink } from "../site/ui";
import { takeCord } from "./cord";
import { isClosed, lightsOut, openCurtain } from "./curtain";
import { playOpening } from "./play";
import type { Opening as Scene } from "./scene";
import { Answer, Back, Frame, Others, Picture, Place, Room, Tools, Wall } from "./styles";
import { useWall } from "./useWall";

/** The Ask button covers this much at the bottom of a phone. */
const ASK = 78;
/** The card in the hand may come this much closer to what is around it. */
const CLOSER = 12;
/** What it stays clear of: the words above it, the work beside it, and the Ask button. */
const aroundCard = (place: HTMLElement) => {
  const { offsetTop: top, offsetLeft: left, offsetWidth: width } = place;
  const narrow = window.matchMedia(media.narrow.replace("@media ", "")).matches;
  const beside = document.documentElement.clientWidth - left - width;
  return { top: top - 2 * CLOSER, bottom: narrow ? ASK : 0, right: Math.max(beside - 2 * CLOSER, 0) };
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

/** A phone that takes the picture away so often has no room for it. */
const CRASHES = 3;

/** The card that says who this is, on the wall behind the page. It can be pulled and turned over. */
const Opening: React.FC = () => {
  const { roomRef, wallRef, frameRef, placeRef } = useWall();
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const backRef = React.useRef<HTMLDivElement | null>(null);
  const turnRef = React.useRef<HTMLButtonElement | null>(null);
  const sceneRef = React.useRef<Scene | null>(null);
  /** When the choices came. */
  const sinceRef = React.useRef(0);
  const [ready, setReady] = React.useState(false);
  /** There is no card, and the page does without. */
  const [failed, setFailed] = React.useState(false);
  /** What can be done to get the card after all. */
  const [offer, setOffer] = React.useState<string | null>(null);
  /** Goes up with every new try, which needs a new canvas. */
  const [turn, setTurn] = React.useState(0);
  const wantedRef = React.useRef(false);
  const outdatedRef = React.useRef(false);
  const crashesRef = React.useRef(0);
  const [box, setBox] = React.useState<Box | null>(null);
  /** Whether the card shows its back, with the choices on it. */
  const [open, setOpen] = React.useState(false);
  const [turned, setTurned] = React.useState(false);

  React.useEffect(() => {
    const room = roomRef.current;
    let gone = false;
    let stop = () => {};
    const cord = takeCord(placeRef.current);
    if (savesData() && !wantedRef.current) {
      if (isClosed()) lightsOut();
      openCurtain();
      cord.drop();
      setFailed(true);
      setOffer("Show my card");
      return;
    }
    const begin = () => {
      cord.drop();
      setReady(true);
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
        free: () => aroundCard(place),
        onWords: openCurtain,
        onTap: () => setOpen(true),
        onBox: setBox,
      });
      sceneRef.current = scene;
      stop = () => {
        scene.stop();
        sound.stop();
      };
      return scene;
    };
    const fail = (error: unknown) => {
      if (gone) return;
      cord.drop();
      outdatedRef.current = error instanceof OutdatedPage;
      setFailed(true);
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
      cord.letGo();
      room?.removeEventListener("webglcontextlost", crash, true);
      leave();
      stop();
      sceneRef.current = null;
    };
  }, [turn, roomRef, placeRef]);

  /** Someone wants the card after all. */
  const again = () => {
    if (outdatedRef.current) return window.location.reload();
    wantedRef.current = true;
    crashesRef.current = 0;
    setFailed(false);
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
    if (placeRef.current) sight.observe(placeRef.current);
    return () => {
      clearTimeout(timer);
      sight.disconnect();
      window.removeEventListener("keydown", leave);
      setTurned(false);
    };
  }, [open, ready, placeRef]);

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
    if (!box) return undefined;
    // Below the question that is printed there, above the line at the foot.
    return { left: box.x, top: box.y + box.height * 0.38, width: box.width, padding: `0 ${box.width * (box.width < 240 ? 0.07 : 0.15)}px` };
  };

  return (
    <Room ref={roomRef} data-intro="" data-plain={failed ? "" : undefined}>
      <Wall ref={wallRef} hidden={failed}>
        <Frame ref={frameRef}>
          <Picture
            key={turn}
            ref={canvasRef}
            role="img"
            aria-label="Viphou’s ID card on a cord: their name, their photo, and that they work at ABA Bank as a UXUI designer. It swings when it is pulled, and turns over when it is tapped"
          />
          <Place ref={placeRef} />
          {ready && (
            <Tools>
              <PillLink as="button" ref={turnRef as never} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
                Turn my card over
              </PillLink>
            </Tools>
          )}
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
        </Frame>
      </Wall>
      {failed && offer && <PillLink as="button" {...{ type: "button" }} onClick={again}>{offer}</PillLink>}
    </Room>
  );
};

export default Opening;
