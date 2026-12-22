import React from "react";
import { useSite } from "../../hooks/useSite";
import TransitionOutlet from "../transition/TransitionOutlet";
import SiteLayout from "./SiteLayout";
import SiteRoutes from "./SiteRoutes";

const NewSite: React.FC = () => {
  useSite("new");

  return (
    <TransitionOutlet>
      {(location) => (
        <SiteLayout path={location.pathname}>
          <SiteRoutes location={location} />
        </SiteLayout>
      )}
    </TransitionOutlet>
  );
};

export default NewSite;
