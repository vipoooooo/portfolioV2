import React from "react";
import { useSite } from "../../hooks/useSite";
import AskButton from "../ask/AskButton";
import AskPanel from "../ask/AskPanel";
import AskProvider from "../ask/AskProvider";
import NowPlaying from "../player/NowPlaying";
import { usePageSound } from "../shared/pageSound";
import TransitionOutlet from "../transition/TransitionOutlet";
import Dock from "./Dock";
import ScrollHandle from "./ScrollHandle";
import SiteLayout from "./SiteLayout";
import SiteRoutes from "./SiteRoutes";
import { dropSpareCord } from "../opening/cord";
import { useLight } from "./useLight";

const NewSite: React.FC = () => {
  useSite("new");
  useLight();
  usePageSound();
  // The first screen has taken it by now, if this page has one.
  React.useEffect(dropSpareCord, []);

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
