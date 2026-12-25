import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import type { Project } from "../../data/portfolio.data";
import { color, ease, font, late, media } from "../../theme/tokens";
import LightSwitch from "../switch/LightSwitch";
import ContactLinks from "./ContactLinks";
import { BACK, parts } from "./parts";

interface RailProps {
  /** On a case study the rail lists its sections instead of Work, Play and About. */
  project?: Project;
  /** The part of the home page that the case study was opened from. */
  cameFrom: number;
  /** The one on screen, or -1 on a page that is not in the list. */
  activeSection: number;
  onSection: (index: number) => void;
}

const Bar = styled.aside`
  position: sticky;
  top: 0;
  height: 100dvh;
  padding: 36px 0 32px;
  display: flex;
  flex-direction: column;
  /* Above the picture on the first screen, which is as wide as the window. */
  z-index: 1;

  ${media.narrow} {
    z-index: 20;
    height: auto;
    /* To the edges of the screen: cards are wider than the words. */
    margin: 0 -20px;
    padding: 14px 20px;
    flex-direction: row;
    align-items: center;
    gap: 10px;
  }
`;

/** The blur of each layer, in pixels, and where it has faded out, from the top. */
const LAYERS = [
  { blur: 1.5, from: 60, to: 100 },
  { blur: 3, from: 40, to: 80 },
  { blur: 6, from: 20, to: 60 },
  { blur: 12, from: 0, to: 45 },
];

/**
 * What scrolls below the bar on a phone blurs more and more towards the top, as
 * on iOS. No edge, and only a breath of the page's colour, for the words.
 */
const Blur = styled.div`
  display: none;

  ${media.narrow} {
    position: absolute;
    z-index: -1;
    inset: -2px 0 -24px;
    display: block;
    pointer-events: none;

    > * {
      position: absolute;
      inset: 0;
    }

    > :last-child {
      background: linear-gradient(${color.page}, transparent);
      opacity: 0.6;
    }

    /* The light of the opening shines up to the edge of the screen. */
    html[data-opening] & {
      display: none;
    }
  }
`;

/** The name, and the light switch that stands behind it like a letter. */
const Head = styled.div`
  display: flex;
  align-items: center;
  margin: 0 0 76px 14px;

  ${media.narrow} {
    flex: 1;
    margin: 0;
  }
`;

const Brand = styled(Link)`
  font: 500 21px/24px ${font.display};
  letter-spacing: -0.5px;
  color: ${color.ink};
  ${late(0.2)}
`;

const Nav = styled.nav`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  ${late(0.2)}

  a,
  button {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    height: 36px;
    padding: 0 14px;
    border-radius: 20px;
    font-size: 15px;
    font-weight: 500;
    white-space: nowrap;
    color: ${color.muted};
    transition: color 0.2s ease;
  }

  [aria-current] {
    color: ${color.ink};
  }

  ${media.hover} {
    a:hover,
    button:hover {
      color: ${color.ink};
    }
  }

  ${media.narrow} {
    flex-direction: row;
    gap: 0;

    a {
      padding: 0 12px;
      /* Pictures pass below them. */
      color: ${color.ink};
    }
  }

  @media (max-width: 430px) {
    a {
      padding: 0 9px;
    }
  }
`;

const BackLink = styled(Link)`
  margin-bottom: 14px;

  ${media.narrow} {
    margin-bottom: 0;
  }
`;

const SectionButton = styled.button`
  ${media.narrow} {
    display: none !important;
  }
`;

const Pill = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  border-radius: 20px;
  background: ${color.base};
  opacity: 0;
  transition: transform 0.45s ${ease.out}, width 0.45s ${ease.out},
    opacity 0.2s ease;
`;

const Foot = styled.div`
  margin-top: auto;
  padding-left: 14px;
  font-size: 14px;
  line-height: 25px;
  color: ${color.muted};
  ${late(0.2)}

  a {
    display: block;
    width: fit-content;
    transition: color 0.2s ease;
  }

  ${media.hover} {
    a:hover {
      color: ${color.ink};
    }
  }

  ${media.narrow} {
    display: none;
  }
`;

/** Puts the pill behind the current link; slides there unless `jump` is set. */
const placePill = (nav: HTMLElement, jump: boolean) => {
  const pill = nav.querySelector<HTMLElement>("[data-pill]");
  if (!pill) return;
  const current = nav.querySelector<HTMLElement>("[aria-current]");
  if (!current || !current.offsetWidth) {
    pill.style.opacity = "0";
    return;
  }
  if (jump) pill.style.transition = "none";
  pill.style.opacity = "1";
  pill.style.width = `${current.offsetWidth}px`;
  pill.style.height = `${current.offsetHeight}px`;
  pill.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
  if (jump) {
    void pill.offsetWidth;
    pill.style.transition = "";
  }
};

const Rail: React.FC<RailProps> = ({ project, cameFrom, activeSection, onSection }) => {
  const navRef = React.useRef<HTMLElement | null>(null);
  const list = project?.id ?? "pages";
  const lastList = React.useRef<string | null>(null);

  // After every render, because the current link can change with any of them.
  React.useLayoutEffect(() => {
    if (!navRef.current) return;
    placePill(navRef.current, lastList.current !== list);
    lastList.current = list;
  });

  React.useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(() => placePill(nav, true));
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  return (
    <Bar>
      <Blur aria-hidden="true">
        {LAYERS.map(({ blur, from, to }) => {
          const [filter, mask] = [`blur(${blur}px)`, `linear-gradient(#000 ${from}%, transparent ${to}%)`];
          return <span key={blur} style={{ backdropFilter: filter, WebkitBackdropFilter: filter, maskImage: mask, WebkitMaskImage: mask }} />;
        })}
        <span />
      </Blur>
      <Head>
        <Brand to="/">Viphou</Brand>
        <LightSwitch />
      </Head>
        <Nav ref={navRef} aria-label={project ? "Case study" : "Main"}>
          <Pill data-pill="" />
          {project ? (
            <>
              <BackLink to={cameFrom ? parts[cameFrom].path : "/#work"} state={BACK}>← {parts[cameFrom].label}</BackLink>
              {project.sections.map((section, index) => (
                <SectionButton
                  key={section.nav}
                  type="button"
                  aria-current={index === activeSection ? "true" : undefined}
                  onClick={() => onSection(index)}
                >
                  {section.nav}
                </SectionButton>
              ))}
            </>
          ) : (
            parts.map(({ id, path, label }, index) => (
              <Link
                key={id}
                // The top of the page is the opening, so the work has a place of its own.
                to={index ? path : `/#${id}`}
                aria-current={index === activeSection ? "page" : undefined}
              >
                {label}
              </Link>
            ))
          )}
        </Nav>
      <Foot>
        <ContactLinks />
      </Foot>
    </Bar>
  );
};

export default Rail;
