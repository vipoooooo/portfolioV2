import React from "react";
import styled from "@emotion/styled";
import {
  PageTitle,
  PillLink,
  PillRow,
  SectionTitle,
} from "../components/site/ui";
import { about, contact, education, jobs } from "../data/portfolio.data";
import { color, media } from "../theme/tokens";

/** Three columns from edge to edge, shared by the text and both lists. */
const WIDE = "@container (min-width: 720px)";
const columns = `
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 32px;
`;

const Page = styled.div`
  container-type: inline-size;

  p {
    margin-top: 16px;
  }
`;

const Words = styled.div`
  margin-bottom: 52px;

  ${WIDE} {
    ${columns}
    margin: 28px 0 72px;

    p {
      margin: 0;
    }
  }
`;

const Milestones = styled.ul`
  margin: 20px 0 52px;

  li {
    display: grid;
    grid-template-columns: 184px 1fr;
    gap: 0 16px;
    padding: 16px 0;
    border-top: 1px solid ${color.line};
  }

  span {
    grid-column: 2;
  }

  small {
    grid-area: 1 / 1;
    font-size: 15px;
    color: ${color.muted};
  }

  b {
    font-weight: 600;
    color: ${color.ink};
  }

  ${media.narrow} {
    li {
      grid-template-columns: 1fr;
      gap: 2px;
    }

    small,
    span {
      grid-area: auto;
    }
  }

  ${WIDE} {
    margin-bottom: 72px;

    li {
      ${columns}
    }

    span {
      grid-area: 1 / 3;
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
          <small>{when}</small>
          <b>{where}</b>
          <span>{role}</span>
        </li>
      ))}
    </Milestones>
  </>
);

const AboutPage: React.FC = () => {
  return (
    <Page>
      <PageTitle as="h2">{about.title}</PageTitle>
      <Words>
        {about.text.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </Words>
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
