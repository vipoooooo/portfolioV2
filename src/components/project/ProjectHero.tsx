import React from "react";
import styled from "@emotion/styled";
import type { Project, ProjectId } from "../../data/portfolio.data";
import { media, radius } from "../../theme/tokens";
import MediaSlot from "../transition/MediaSlot";
import { mediaBox } from "../transition/mediaStyles";

const objectPosition: Partial<Record<ProjectId, string>> = {
  "eccc-website": "50% 60%",
};

const Hero = styled.div`
  ${mediaBox}
  --pad: 44px;
  height: 460px;
  border-radius: ${radius.tile}px;

  [data-media] {
    transition: filter 0.35s ease;
  }

  [data-media="phone"] {
    top: 44px;
    width: 250px;
    translate: -50% 0;
  }

  ${media.narrow} {
    --pad: 28px;
    height: 340px;
    border-radius: ${radius.tileSmall}px;

    [data-media="phone"] {
      top: 32px;
      width: 200px;
    }
  }

  /* Never taller than the devices, whose lower end is cut off. */
  &[data-flight-box="filelog"] {
    width: 100%;
    height: auto;
    max-height: 460px;
    aspect-ratio: 3 / 2;

    ${media.narrow} {
      max-height: 340px;
    }
  }
`;

const ProjectHero: React.FC<{ project: Project }> = ({ project }) => (
  <Hero data-flight-box={project.id}>
    <MediaSlot id={project.id} objectPosition={objectPosition[project.id]} />
  </Hero>
);

export default ProjectHero;
