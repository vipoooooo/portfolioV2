import React from "react";
import styled from "@emotion/styled";
import AskChips from "../components/ask/AskChips";
import NextProject from "../components/project/NextProject";
import ProjectHero from "../components/project/ProjectHero";
import ProjectSection from "../components/project/ProjectSection";
import { PageTitle } from "../components/site/ui";
import { getProject, projects, type Project } from "../data/portfolio.data";
import { usePageTitle } from "../hooks/usePageTitle";
import { color, media } from "../theme/tokens";
import NotFoundPage from "./NotFoundPage";

const Article = styled.article`
  max-width: 820px;
  margin: 0 auto;
`;

const Title = styled(PageTitle)`
  margin: 36px 0 12px;
  white-space: pre-line;
`;

const Lead = styled.p`
  text-wrap: pretty;
`;

const Facts = styled.dl`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
  margin-top: 32px;
  padding: 22px 0;
  border-block: 1px solid ${color.line};

  dt {
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    color: ${color.muted};
  }

  dd {
    margin-top: 3px;
    font-size: 15px;
    font-weight: 500;
    line-height: 22px;
    color: ${color.ink};
  }

  ${media.narrow} {
    grid-template-columns: 1fr;
    gap: 14px;
  }
`;

const CaseStudy: React.FC<{ project: Project }> = ({ project }) => {
  usePageTitle(project.name);
  const next = projects[(projects.indexOf(project) + 1) % projects.length];

  return (
    <Article data-case="">
      <ProjectHero project={project} />
      <Title>{project.title}</Title>
      <Lead>{project.lead}</Lead>
      <Facts>
        {project.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </Facts>
      <AskChips questions={project.suggested} />
      {project.sections.map((section, index) => (
        <ProjectSection key={section.nav} section={section} index={index} />
      ))}
      <NextProject project={next} />
    </Article>
  );
};

const ProjectPage: React.FC<{ id?: string }> = ({ id }) => {
  const project = getProject(id);
  return project ? (
    <CaseStudy key={project.id} project={project} />
  ) : (
    <NotFoundPage />
  );
};

export default ProjectPage;
