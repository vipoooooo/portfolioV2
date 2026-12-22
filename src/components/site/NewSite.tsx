import React from "react";
import { useLocation } from "react-router-dom";
import { useSite } from "../../hooks/useSite";
import SiteLayout from "./SiteLayout";
import SiteRoutes from "./SiteRoutes";

const NewSite: React.FC = () => {
  useSite("new");
  const location = useLocation();

  return (
    <SiteLayout path={location.pathname}>
      <SiteRoutes location={location} />
    </SiteLayout>
  );
};

export default NewSite;
