import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import { contact, hello } from "../../data/portfolio.data";
import { atNight, late, media } from "../../theme/tokens";
import { PageTitle, PillLink, PillRow } from "../site/ui";

const Words = styled.div`
  position: relative;
  z-index: 1;
  /* The cord of the card runs down behind the words, and can be pulled there. */
  pointer-events: none;

  > * {
    pointer-events: auto;
    width: fit-content;
  }

  > h1 {
    /* Each line stays whole beside an open panel, too. */
    font-size: clamp(34px, 5.2cqw, 44px);
    line-height: 1.09;
    ${late(0)}
  }

  /* The lamp shines on the wall behind them. */
  ${atNight} {
    h1 span {
      color: #bdb2a1;
    }
  }

  > :last-child {
    margin-top: 24px;
    ${late(0.1)}
  }

  ${media.narrow} {
    > :last-child {
      margin-top: 18px;
    }
  }
`;

const PagePill = PillLink.withComponent(Link);

/** The first words of the site: what is here, who made it, and how to reach them. */
const Hello: React.FC = () => (
  <Words data-intro="">
    <PageTitle>
      {hello.title}
      <br />
      <span>{hello.more}</span>
    </PageTitle>
    <PillRow>
      <PillLink tone="dark" href={`mailto:${contact.email}`}>
        Get in touch
      </PillLink>
      <PagePill to="/about">More about me</PagePill>
    </PillRow>
  </Words>
);

export default Hello;
