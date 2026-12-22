import React from "react";
import { Link } from "react-router-dom";
import styled from "@emotion/styled";
import { PageTitle, PillLink, PillRow } from "../components/site/ui";
import { usePageTitle } from "../hooks/usePageTitle";

const Text = styled.p`
  margin-top: 16px;
`;

const HomeLink = PillLink.withComponent(Link);

const NotFoundPage: React.FC = () => {
  usePageTitle("Page not found");

  return (
    <div>
      <PageTitle>Page not found</PageTitle>
      <Text>This address doesn’t lead anywhere. The work is all on one page.</Text>
      <PillRow>
        <HomeLink tone="dark" to="/">
          See the work
        </HomeLink>
      </PillRow>
    </div>
  );
};

export default NotFoundPage;
