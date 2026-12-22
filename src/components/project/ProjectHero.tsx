import React from "react";
import styled from "@emotion/styled";
import type { Project, ProjectId } from "../../data/portfolio.data";
import { media, radius } from "../../theme/tokens";
import MediaSlot from "../transition/MediaSlot";
import { mediaBox } from "../transition/mediaStyles";

const objectPosition: Partial<Record<ProjectId, string>> = {
  "eccc-website": "50% 60%",
  filelog: "50% 40%",
};

const Hero = styled.div`
  ${mediaBox}
  height: 460px;
  border-radius: ${radius.tile}px;

  [data-media="phone"] {
    top: 44px;
    width: 250px;
    translate: -50% 0;
  }

  ${media.narrow} {
    height: 340px;
    border-radius: ${radius.tileSmall}px;

    [data-media="phone"] {
      top: 32px;
      width: 200px;
    }
  }
`;

const ProjectHero: React.FC<{ project: Project }> = ({ project }) => (
  <Hero data-flight-box={project.id}>
    <MediaSlot id={project.id} objectPosition={objectPosition[project.id]} />
  </Hero>
);

export default ProjectHero;
