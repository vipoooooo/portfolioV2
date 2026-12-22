import React from "react";
import styled from "@emotion/styled";
import { Link, NavLink } from "react-router-dom";
import type { Project } from "../../data/portfolio.data";
import { color, ease, font, media } from "../../theme/tokens";
import Face from "../face/Face";
import ContactLinks from "./ContactLinks";

interface RailProps {
  /** On a case study the rail lists its sections instead of the pages. */
  project?: Project;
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

  ${media.narrow} {
    z-index: 20;
    height: auto;
    padding: 14px 0;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    background: ${color.page};
  }
`;

const Brand = styled(Link)`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 76px 12px;
  font: 500 21px/24px ${font.display};
  letter-spacing: -0.5px;
  color: ${color.ink};

  [data-face] {
    margin: -18px -4px -18px -8px;
  }

  ${media.narrow} {
    flex: 1;
    margin: 0;

    [data-face] {
      width: 46px;
      height: 46px;
      margin: -8px -2px -8px -6px;
    }
  }
`;

const Nav = styled.nav`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;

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
  transition: transform 0.45s ${ease.out}, width 0.45s ${ease.out};
`;

const Foot = styled.div`
  margin-top: auto;
  padding-left: 14px;
  font-size: 14px;
  line-height: 25px;
  color: ${color.muted};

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

const pages = [
  { to: "/", label: "Work" },
  { to: "/play", label: "Play" },
  { to: "/about", label: "About" },
];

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

const Rail: React.FC<RailProps> = ({ project, activeSection, onSection }) => {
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
      <Brand to="/">
        <Face size={60} />
        Viphou
      </Brand>
      <Nav ref={navRef} aria-label={project ? "Case study" : "Main"}>
        <Pill data-pill="" />
        {project ? (
          <>
            <BackLink to="/">← Work</BackLink>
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
          pages.map((page) => (
            <NavLink key={page.to} to={page.to} end>
              {page.label}
            </NavLink>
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
