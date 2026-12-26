import React from "react";
import styled from "@emotion/styled";
import { page } from "../components/site/paged";
import Hello from "../components/work/Hello";
import ProjectTile from "../components/work/ProjectTile";
import { TILE_SMALL } from "../components/work/tile";
import { projects } from "../data/portfolio.data";
import { late, media } from "../theme/tokens";

/** Everything in it goes by its width, so it also adapts to an open Ask panel. */
const Whole = styled.div`
  container-type: inline-size;
`;

/** The first project as high as the other two beside it. */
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

  ${projects.map((_, index) => `> :nth-of-type(${index + 1}) { ${late(0.4 + 0.08 * index)} }`).join("\n")}
`;

const WorkPage: React.FC = () => (
  <Whole>
    <Hello />
    <Grid>
      {projects.map((project, index) => (
        <ProjectTile key={project.id} project={project} tall={index === 0} />
      ))}
    </Grid>
  </Whole>
);

export default WorkPage;
