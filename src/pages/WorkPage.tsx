import React from "react";
import styled from "@emotion/styled";
import PartIntro from "../components/site/PartIntro";
import { page } from "../components/site/paged";
import InShort from "../components/work/InShort";
import ProjectTile from "../components/work/ProjectTile";
import { TILE_SMALL } from "../components/work/tile";
import { projects } from "../data/portfolio.data";
import { media } from "../theme/tokens";

/** Tiles size themselves by this, so they also adapt to an open Ask panel. */
const Tiles = styled.div`
  container-type: inline-size;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px 24px;

  ${TILE_SMALL} {
    grid-template-columns: 1fr;
  }

  ${media.paged} {
    gap: 24px;
  }

  > * {
    ${page}
  }
`;

const WorkPage: React.FC = () => {
  return (
    <Tiles>
      <PartIntro
        title="Take a look around."
        more="An app, an archive and a desk full of paper."
      />
      <Grid>
        {projects.map((project, index) => (
          <ProjectTile key={project.id} project={project} tall={index === 0} />
        ))}
      </Grid>
      <InShort />
    </Tiles>
  );
};

export default WorkPage;
