import React from "react";
import styled from "@emotion/styled";
import {
  PageTitle,
  PillLink,
  PillRow,
  SectionTitle,
} from "../components/site/ui";
import { contact, jobs } from "../data/portfolio.data";
import { usePageTitle } from "../hooks/usePageTitle";
import { color, media } from "../theme/tokens";

const Page = styled.div`
  max-width: 640px;

  p {
    margin-top: 16px;
  }
`;

const Jobs = styled.ul`
  margin: 52px 0;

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

const AboutPage: React.FC = () => {
  usePageTitle("About");

  return (
    <Page>
      <PageTitle>I like finding where people get stuck, then fixing it.</PageTitle>
      <p>
        I’m a product designer who also builds. So far that has meant a telecom
        app used by all ages, a public archive for a tribunal, and a filing
        system for a ministry.
      </p>
      <p>
        I look for clarity first, then polish the small moments that make a
        product feel good to use.
      </p>
      <Jobs>
        {jobs.map((job) => (
          <li key={job.where}>
            <span>{job.when}</span>
            <div>
              <b>{job.where}</b>
              {job.role}
            </div>
          </li>
        ))}
      </Jobs>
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
