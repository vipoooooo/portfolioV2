import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import { contact, short } from "../../data/portfolio.data";
import { stop } from "../site/paged";
import { PillLink, PillRow, SectionTitle } from "../site/ui";

const Strip = styled.section`
  margin-top: 96px;

  p {
    max-width: 620px;
    margin-top: 12px;
    text-wrap: pretty;
  }

  @container (max-width: 460px) {
    margin-top: 72px;
  }

  ${stop(96)}
`;

const PagePill = PillLink.withComponent(Link);

/** Who this is and how to reach them, for people who never scroll past Play. */
const InShort: React.FC = () => (
  <Strip data-intro="" aria-labelledby="in-short">
    <SectionTitle id="in-short">{short.title}</SectionTitle>
    <p>{short.text}</p>
    <PillRow>
      <PillLink tone="dark" href={`mailto:${contact.email}`}>
        Get in touch
      </PillLink>
      <PagePill to="/about">More about me</PagePill>
    </PillRow>
  </Strip>
);

export default InShort;
