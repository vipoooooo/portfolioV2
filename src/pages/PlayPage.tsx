import React from "react";
import styled from "@emotion/styled";
import Badge from "../components/badge/Badge";
import PhotoBooth from "../components/booth/PhotoBooth";
import Clock from "../components/clock/Clock";
import Desk from "../components/play/Desk";
import RecordPlayer from "../components/player/RecordPlayer";
import PartIntro from "../components/site/PartIntro";
import { page } from "../components/site/paged";
import Sculpture from "../components/statue/Sculpture";
import { media, radius } from "../theme/tokens";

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

/** On phones it is scaled, and doing that to a cut-out leaves dark specks. */
const Frame = styled.div`
  ${media.paged} {
    overflow: hidden;
    border-radius: ${radius.tile}px;
  }
`;

const PlayPage: React.FC = () => {
  return (
    <>
      <PartIntro
        title="Go on, touch things."
        more="Pieces of my projects, loose on a table."
      />
      <Sections>
        <div>
          <Frame data-card="">
            <Desk />
          </Frame>
        </div>
        <Sculpture />
        <RecordPlayer />
        <Clock />
        <PhotoBooth />
        <Badge />
      </Sections>
    </>
  );
};

export default PlayPage;
