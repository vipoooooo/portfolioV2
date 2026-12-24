import React from "react";
import styled from "@emotion/styled";
import Desk from "../components/play/Desk";
import RecordPlayer from "../components/player/RecordPlayer";
import { PageTitle } from "../components/site/ui";
import Sculpture from "../components/statue/Sculpture";
import { usePageTitle } from "../hooks/usePageTitle";

const Intro = styled.div`
  padding-bottom: 24px;
`;

const PlayPage: React.FC = () => {
  usePageTitle("Play");

  return (
    <>
      <Intro>
        <PageTitle>
          Go on, touch things.
          <br />
          <span>Pieces of my projects, loose on a table.</span>
        </PageTitle>
      </Intro>
      <Desk />
      <Sculpture />
      <RecordPlayer />
    </>
  );
};

export default PlayPage;
