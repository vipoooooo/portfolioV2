import React from "react";
import styled from "@emotion/styled";
import Badge from "../components/badge/Badge";
import PhotoBooth from "../components/booth/PhotoBooth";
import RecordPlayer from "../components/player/RecordPlayer";
import PartIntro from "../components/site/PartIntro";
import { page } from "../components/site/paged";
import Sculpture from "../components/statue/Sculpture";
import { media } from "../theme/tokens";

/**
 * The one place for the gap, so that it is the same between all of them.
 * The button machine (components/button) is finished but hidden for now: to
 * show it again, put <ButtonMachine /> back after the record player.
 */
const Sections = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  padding-bottom: 40px;

  > * {
    ${page}
  }

  ${media.paged} {
    && > * > [data-card] {
      height: 100%;
    }
  }
`;

const PlayPage: React.FC = () => {
  return (
    <>
      <PartIntro
        title="Go on, touch things."
        more="Things I built just for fun."
      />
      <Sections>
        <Sculpture />
        <RecordPlayer />
        <PhotoBooth />
        <Badge />
      </Sections>
    </>
  );
};

export default PlayPage;
