import React from "react";
import styled from "@emotion/styled";
import { stop } from "./paged";
import { PageTitle } from "./ui";

const Intro = styled.div`
  padding-bottom: 32px;
  ${stop(80)}
`;

/** The two lines that a part of the home page begins with. */
const PartIntro: React.FC<{ title: string; more: string }> = ({ title, more }) => (
  <Intro data-intro="">
    <PageTitle as="h2">
      {title}
      <br />
      <span>{more}</span>
    </PageTitle>
  </Intro>
);

export default PartIntro;
