import React from "react";
import styled from "@emotion/styled";
import { getProject } from "../../data/portfolio.data";
import { useNarrow } from "../../hooks/useNarrow";
import { color, ease, FLOAT_PANEL, media } from "../../theme/tokens";
import { useAsk } from "../ask/askContext";
import ContactLinks from "./ContactLinks";
import Rail from "./Rail";
import { useAddress } from "./useAddress";
import { partAt, partIds } from "./parts";
import { sectionId, useActiveSection } from "./useActiveSection";

const NONE: string[] = [];

interface SiteLayoutProps {
  /** Path of the page being shown. */
  path: string;
  children: React.ReactNode;
}

const Shell = styled.div`
  display: grid;
  grid-template-columns: 212px minmax(0, 1fr);
  gap: 32px;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 32px;
  transition: padding 0.5s ${ease.out};

  /* Beside an open Ask panel, unless there is no room and it floats. */
  @media (min-width: ${FLOAT_PANEL + 1}px) {
    &[data-asking] {
      max-width: none;
      margin-right: 0;
      padding-right: 432px;
    }
  }

  ${media.narrow} {
    display: block;
    padding: 0 20px;
  }
`;

const Main = styled.main`
  min-height: 100dvh;
  padding: 36px 0 140px;

  &:focus-visible {
    outline: 0;
  }

  ${media.narrow} {
    padding-top: 20px;
  }
`;

/** On phones the rail has no room for the contact links, so they end the page. */
const PhoneFoot = styled.div`
  display: none;

  ${media.narrow} {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    margin-top: 64px;
    /* The end of the page is a place to rest, too. */
    scroll-snap-align: end;
    scroll-margin-bottom: 140px;
    font-size: 14px;
    color: ${color.muted};
  }
`;

const SiteLayout: React.FC<SiteLayoutProps> = ({ path, children }) => {
  const project = getProject(path.match(/^\/project\/([^/]+)\/?$/)?.[1]);
  const { open } = useAsk();
  const isCovered = useNarrow() && open;
  const part = partAt(path);
  const ids = React.useMemo(
    () => project?.sections.map((_, index) => sectionId(index)),
    [project]
  );
  const activeSection = useActiveSection(
    ids ?? (part < 0 ? NONE : partIds),
    part < 0 ? path : "home",
    // The home page begins above its first part.
    project ? 0 : part || -1
  );

  // A project leads back to the part that it was opened from.
  const [cameFrom, setCameFrom] = React.useState(0);
  const partNow = Math.max(activeSection, 0);
  if (part >= 0 && cameFrom !== partNow) setCameFrom(partNow);

  useAddress(part >= 0);

  const scrollToSection = (index: number) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(sectionId(index))
      ?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
  };

  return (
    <Shell data-asking={open ? "" : undefined} inert={isCovered}>
      <Rail
        project={project}
        cameFrom={cameFrom}
        activeSection={activeSection}
        onSection={scrollToSection}
      />
      <Main id="main" tabIndex={-1}>
        {children}
        <PhoneFoot data-foot="">
          <ContactLinks />
        </PhoneFoot>
      </Main>
    </Shell>
  );
};

export default SiteLayout;
