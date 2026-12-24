import React from "react";
import styled from "@emotion/styled";
import Desk from "../components/play/Desk";
import RecordPlayer from "../components/player/RecordPlayer";
import { PageTitle } from "../components/site/ui";
import Sculpture from "../components/statue/Sculpture";
import { usePageTitle } from "../hooks/usePageTitle";

const Intro = styled.div`
  padding-bottom: 32px;
`;

/** The one place for the gap, so that it is the same between all of them. */
const Sections = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  padding-bottom: 40px;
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
      <Sections>
        <Desk />
        <Sculpture />
        <RecordPlayer />
      </Sections>
    </>
  );
};

export default PlayPage;
