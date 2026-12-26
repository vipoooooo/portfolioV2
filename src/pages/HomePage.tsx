import React from "react";
import styled from "@emotion/styled";
import Lamp from "../components/opening/Lamp";
import { stop } from "../components/site/paged";
import { parts } from "../components/site/parts";
import { useCards } from "../components/site/useCards";
import { usePageTitle } from "../hooks/usePageTitle";
import { media } from "../theme/tokens";
import AboutPage from "./AboutPage";
import PlayPage from "./PlayPage";
import WorkPage from "./WorkPage";

/** Far more room than between the cards inside a part, so it reads as a new one. */
const Part = styled.section`
  /* Above the light on the wall. */
  position: relative;
  z-index: 1;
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

  /* The other two rest at their first words. */
  &#about {
    ${stop(80)}
  }
`;

const pages = { work: WorkPage, play: PlayPage, about: AboutPage };

/** Work, Play and About below each other. `part` is the one in the address. */
const HomePage: React.FC<{ part: number }> = ({ part }) => {
  usePageTitle(part > 0 ? parts[part].label : undefined);
  useCards();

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
      <Lamp />
      {all}
    </>
  );
};

export default HomePage;
