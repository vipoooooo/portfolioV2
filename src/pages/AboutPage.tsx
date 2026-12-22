import React from "react";
import styled from "@emotion/styled";
import {
  PageTitle,
  PillLink,
  PillRow,
  SectionTitle,
} from "../components/site/ui";
import { about, contact, education, jobs } from "../data/portfolio.data";
import { usePageTitle } from "../hooks/usePageTitle";
import { color, media } from "../theme/tokens";

const Page = styled.div`
  max-width: 640px;

  p {
    margin-top: 16px;
  }

  p + h2 {
    margin-top: 52px;
  }
`;

const Milestones = styled.ul`
  margin: 20px 0 52px;

  li {
    display: grid;
    grid-template-columns: 184px 1fr;
    gap: 16px;
    padding: 16px 0;
    border-top: 1px solid ${color.line};
  }

  span {
    font-size: 15px;
    color: ${color.muted};
  }

  b {
    display: block;
    font-weight: 600;
    color: ${color.ink};
  }

  ${media.narrow} {
    li {
      grid-template-columns: 1fr;
      gap: 2px;
    }
  }
`;

const Timeline: React.FC<{ title: string; items: typeof jobs }> = ({
  title,
  items,
}) => (
  <>
    <SectionTitle>{title}</SectionTitle>
    <Milestones aria-label={title}>
      {items.map(({ when, where, role }) => (
        <li key={where}>
          <span>{when}</span>
          <div>
            <b>{where}</b>
            {role}
          </div>
        </li>
      ))}
    </Milestones>
  </>
);

const AboutPage: React.FC = () => {
  usePageTitle("About");

  return (
    <Page>
      <PageTitle>{about.title}</PageTitle>
      {about.text.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <Timeline title="Work" items={jobs} />
      <Timeline title="Education" items={education} />
      <SectionTitle>Say hi</SectionTitle>
      <p>Have a role or a project in mind? I’d like to hear about it.</p>
      <PillRow>
        <PillLink tone="dark" href={`mailto:${contact.email}`}>
          Email me
        </PillLink>
        <PillLink href={contact.telegram}>Telegram</PillLink>
        <PillLink href={contact.linkedin}>LinkedIn</PillLink>
      </PillRow>
    </Page>
  );
};

export default AboutPage;
