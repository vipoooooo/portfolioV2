import React from "react";
import styled from "@emotion/styled";
import { PageTitle, PillLink } from "../components/site/ui";
import CurrentJob from "../components/work/CurrentJob";
import ProjectTile from "../components/work/ProjectTile";
import { TILE_SMALL } from "../components/work/tile";
import { contact, projects } from "../data/portfolio.data";
import { usePageTitle } from "../hooks/usePageTitle";
import { media } from "../theme/tokens";

const Intro = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  padding-bottom: 44px;

  ${media.narrow} {
    padding-bottom: 28px;

    a {
      display: none;
    }
  }
`;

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
`;

const WorkPage: React.FC = () => {
  usePageTitle();

  return (
    <>
      <Intro data-intro="">
        <PageTitle>
          Hi, I’m Viphou.
          <br />
          <span>Product designer at ABA Bank. I build things too.</span>
        </PageTitle>
        <PillLink tone="dark" href={`mailto:${contact.email}`}>
          Get in touch
        </PillLink>
      </Intro>
      <Tiles>
        <Grid>
          {projects.map((project, index) => (
            <ProjectTile key={project.id} project={project} tall={index === 0} />
          ))}
        </Grid>
        <CurrentJob />
      </Tiles>
    </>
  );
};

export default WorkPage;
