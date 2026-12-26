import React from "react";
import styled from "@emotion/styled";
import LogoPointer from "../components/about/LogoPointer";
import { usePointerLogo } from "../components/about/usePointerLogo";
import Clock from "../components/clock/Clock";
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
    position: relative;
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

  /* The whole row is the link. */
  a {
    color: inherit;
    text-decoration: none;

    &::after {
      position: absolute;
      inset: 0;
      content: "";
    }

    /* A finger has no pointer that could turn into a logo. */
    i {
      margin-left: 6px;
      font-style: normal;
      font-weight: 400;
      color: ${color.muted};
    }
  }

  ${media.hover} {
    a i {
      display: none;
    }

    /* The logo is the pointer now. */
    &[data-logo] a {
      cursor: none;
    }

    /* It lies on the words of its row, so those step back. */
    li > * {
      transition: opacity 0.2s ease;
    }

    &[data-logo] li:hover > * {
      opacity: 0.14;
    }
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

/**
 * The end of the page. The clock stands in the free corner on the right and takes
 * no room from the words: beside the title, or beside all of it where that fits.
 */
const Foot = styled.div`
  position: relative;
`;

const Corner = styled.div`
  position: absolute;
  top: -18px;
  right: 0;
  width: 116px;
  /* The clock ends where the page does, not the free room around it. */
  translate: 13% 0;

  @container (min-width: 640px) {
    top: auto;
    bottom: -14px;
    width: 180px;
  }
`;

const Timeline: React.FC<{ title: string; items: typeof jobs }> = ({
  title,
  items,
}) => {
  const { logo, spot, follow, leave } = usePointerLogo();
  const logos = items.flatMap(({ site }) => site ?? []);

  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <Milestones aria-label={title} data-logo={logo} onPointerLeave={leave}>
        {items.map(({ when, where, role, site }) => (
          <li key={where} onPointerMove={follow(site?.logo)} onPointerEnter={follow(site?.logo)}>
            <small>{when}</small>
            <b>
              {site ? (
                <a href={site.href} target="_blank" rel="noreferrer">
                  {where}
                  <i aria-hidden="true">↗</i>
                </a>
              ) : (
                where
              )}
            </b>
            <span>{role}</span>
          </li>
        ))}
      </Milestones>
      {logos.length > 0 && <LogoPointer logos={logos} logo={logo} spot={spot} />}
    </>
  );
};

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
      <Foot>
        <SectionTitle>Say hi</SectionTitle>
        <p>Have a role or a project in mind? I’d like to hear about it.</p>
        <PillRow>
          <PillLink tone="dark" href={`mailto:${contact.email}`}>
            Email me
          </PillLink>
          <PillLink href={contact.telegram}>Telegram</PillLink>
          <PillLink href={contact.linkedin}>LinkedIn</PillLink>
        </PillRow>
        <Corner>
          <Clock />
        </Corner>
      </Foot>
    </Page>
  );
};

export default AboutPage;
