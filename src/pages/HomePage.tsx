import React from "react";
import styled from "@emotion/styled";
import { stop } from "../components/site/paged";
import { parts } from "../components/site/parts";
import { useCards } from "../components/site/useCards";
import { useOneStop } from "../components/site/useOneStop";
import { usePageTitle } from "../hooks/usePageTitle";
import Opening from "../components/opening/Opening";
import { media } from "../theme/tokens";
import AboutPage from "./AboutPage";
import PlayPage from "./PlayPage";
import WorkPage from "./WorkPage";

/** Far more room than between the cards inside a part, so it reads as a new one. */
const Part = styled.section`
  /* As far from the top of the window as the first part. */
  scroll-margin-top: 36px;

  &:focus-visible {
    outline: 0;
  }

  & + & {
    margin-top: 240px;
  }

  ${media.narrow} {
    /* Below the bar with the menu. */
    scroll-margin-top: 80px;

    & + & {
      margin-top: 150px;
    }
  }

  /* On a phone it looks over the edge of the first screen. */
  &#work {
    position: relative;
    z-index: 1;
    transition: opacity 0.6s ease 0.2s;

    html[data-opening] & {
      opacity: 0;
    }
  }

  /* The other two rest at their first words. */
  &#about {
    ${stop(80)}
  }
`;

const pages = { work: WorkPage, play: PlayPage, about: AboutPage };

/** The opening, and then Work, Play and About below each other. `part` is the one in the address. */
const HomePage: React.FC<{ part: number }> = ({ part }) => {
  usePageTitle(part > 0 ? parts[part].label : undefined);
  useCards();
  useOneStop();

  const all = parts.map(({ id, label }) => {
    const Page = pages[id];
    return (
      <Part key={id} id={id} data-part="" tabIndex={-1} aria-label={label}>
        <Page />
      </Part>
    );
  });

  return (
    <>
      <Opening />
      {all}
    </>
  );
};

export default HomePage;
