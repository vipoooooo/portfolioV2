import React from "react";
import styled from "@emotion/styled";
import Opening from "../components/opening/Opening";
import { BAR, page, stop } from "../components/site/paged";
import Hello from "../components/work/Hello";
import ProjectTile from "../components/work/ProjectTile";
import { TILE_SMALL } from "../components/work/tile";
import { projects } from "../data/portfolio.data";
import { late, media } from "../theme/tokens";

/** Everything in it goes by its width, so it also adapts to an open Ask panel. */
const Whole = styled.div`
  /* The wall with the card is placed in it. */
  position: relative;
  container-type: inline-size;
`;

/** The words at the top, the card at the left, and the work beside it. */
const Grid = styled.div`
  display: grid;
  grid-template-columns: clamp(210px, 30cqw, 340px) minmax(0, 1fr);
  gap: 36px 40px;

  /* No card, so the work has all the room. */
  &:has([data-plain]) {
    grid-template-columns: minmax(0, 1fr);
  }

  ${TILE_SMALL} {
    display: block;
  }
`;

/** On a phone the words and the card are the first screen, and else each has its place in the grid. */
const First = styled.div`
  display: contents;

  > :first-of-type {
    grid-column: 1 / -1;
  }

  ${TILE_SMALL} {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 28px;

    > :last-child:not([data-plain]) {
      height: 440px;
    }
  }

  ${media.paged} {
    min-height: calc(100svh - ${BAR}px - 60px);
    margin-bottom: 24px;

    > :last-child:not([data-plain]) {
      flex: 1;
      height: auto;
      min-height: 294px;
    }
  }

  ${stop(BAR)}
`;

const Projects = styled.div`
  position: relative;
  z-index: 1;
  display: grid;
  gap: 32px;

  ${media.paged} {
    gap: 24px;
  }

  > * {
    ${page}
  }

  ${projects.map((_, index) => `> :nth-of-type(${index + 1}) { ${late(0.2 + 0.08 * index)} }`).join("\n")}
`;

const WorkPage: React.FC = () => (
  <Whole>
    <Grid>
      <First>
        <Hello />
        <Opening />
      </First>
      <Projects>
        {projects.map((project) => <ProjectTile key={project.id} project={project} />)}
      </Projects>
    </Grid>
  </Whole>
);

export default WorkPage;
