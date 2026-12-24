import React from "react";
import styled from "@emotion/styled";
import { useSite } from "../../hooks/useSite";
import { media } from "../../theme/tokens";
import AskButton from "../ask/AskButton";
import AskPanel from "../ask/AskPanel";
import AskProvider from "../ask/AskProvider";
import NowPlaying from "../player/NowPlaying";
import TransitionOutlet from "../transition/TransitionOutlet";
import ScrollHandle from "./ScrollHandle";
import SiteLayout from "./SiteLayout";
import SiteRoutes from "./SiteRoutes";

/** On small screens the music and the Ask button share one row. */
const Dock = styled.div`
  display: contents;

  ${media.narrow} {
    position: fixed;
    z-index: 30;
    inset: auto 0 18px;
    display: flex;
    justify-content: center;
    gap: 8px;
    padding: 0 8px;
    pointer-events: none;

    > * {
      pointer-events: auto;
    }
  }
`;

const NewSite: React.FC = () => {
  useSite("new");

  return (
    <AskProvider>
      <TransitionOutlet>
        {(location) => (
          <SiteLayout path={location.pathname}>
            <SiteRoutes location={location} />
          </SiteLayout>
        )}
      </TransitionOutlet>
      <Dock>
        <NowPlaying />
        <AskButton />
      </Dock>
      <AskPanel />
      <ScrollHandle />
    </AskProvider>
  );
};

export default NewSite;
