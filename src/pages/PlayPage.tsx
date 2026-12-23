import React from "react";
import styled from "@emotion/styled";
import Desk from "../components/play/Desk";
import RenewDemo from "../components/play/RenewDemo";
import StatusDemo from "../components/play/StatusDemo";
import TopUpDemo from "../components/play/TopUpDemo";
import { PageTitle } from "../components/site/ui";
import Sculpture from "../components/statue/Sculpture";
import { usePageTitle } from "../hooks/usePageTitle";
import { color } from "../theme/tokens";

const Intro = styled.div`
  padding-bottom: 24px;
`;

const Demos = styled.div`
  container-type: inline-size;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;

  p {
    padding: 12px 4px 0;
    font-size: 15px;
    line-height: 22px;
  }

  b {
    display: block;
    font-weight: 600;
    color: ${color.ink};
  }

  @container (max-width: 760px) {
    grid-template-columns: 1fr;
  }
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
      <Demos>
        <Row>
          <div>
            <RenewDemo />
            <p>
              <b>Press to renew</b>
              The SmartNas ring answers one question: how much do I have left?
            </p>
          </div>
          <div>
            <StatusDemo />
            <p>
              <b>Press to move it along</b>A Filelog tag always says where a
              document is.
            </p>
          </div>
          <div>
            <TopUpDemo />
            <p>
              <b>Press to top up</b>
              The balance rolls, so you can see that the money arrived.
            </p>
          </div>
        </Row>
      </Demos>
    </>
  );
};

export default PlayPage;
