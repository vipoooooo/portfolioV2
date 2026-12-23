import React from "react";
import { useSite } from "../../hooks/useSite";
import AskButton from "../ask/AskButton";
import AskPanel from "../ask/AskPanel";
import AskProvider from "../ask/AskProvider";
import TransitionOutlet from "../transition/TransitionOutlet";
import ScrollHandle from "./ScrollHandle";
import SiteLayout from "./SiteLayout";
import SiteRoutes from "./SiteRoutes";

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
      <AskButton />
      <AskPanel />
      <ScrollHandle />
    </AskProvider>
  );
};

export default NewSite;
