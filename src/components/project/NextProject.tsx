import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import type { Project } from "../../data/portfolio.data";
import { color, ease, font, media, radius } from "../../theme/tokens";

const Bar = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 88px;
  padding: 26px 30px;
  border-radius: ${radius.tile}px;
  background: ${color.base};
  color: ${color.ink};
  transition: transform 0.3s ${ease.out};

  small {
    display: block;
    font-size: 15px;
    color: ${color.body};
  }

  b {
    display: block;
    font: 500 28px/34px ${font.display};
    letter-spacing: -0.8px;
  }

  ${media.hover} {
    @media (prefers-reduced-motion: no-preference) {
      &:hover {
        transform: scale(1.01);
      }
    }
  }
`;

const NextProject: React.FC<{ project: Project }> = ({ project }) => (
  <Bar to={`/project/${project.id}`} data-flight-next={project.id}>
    <span>
      <small>Next project</small> <b>{project.name}</b>
    </span>
    <svg
      width="22"
      height="22"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
    </svg>
  </Bar>
);

export default NextProject;
