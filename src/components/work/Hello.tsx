import React from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import { contact, hello } from "../../data/portfolio.data";
import { late, media } from "../../theme/tokens";
import FlagWord from "../flag/FlagWord";
import { stop } from "../site/paged";
import { PageTitle, PillLink, PillRow } from "../site/ui";

const Words = styled.div`
  padding-bottom: 36px;
  ${stop(80)}

  > h1 {
    /* One sentence that fills each line before it begins the next. */
    text-wrap: wrap;
    font-size: clamp(34px, 5.2cqw, 44px);
    line-height: 1.09;
    ${late(0.2)}
  }

  > :last-child {
    margin-top: 24px;
    ${late(0.3)}
  }

  ${media.narrow} {
    padding-bottom: 28px;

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
      <FlagWord flag={hello.place.flag}>{hello.place.name}</FlagWord>{" "}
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
