import React from "react";
import PhotoBooth from "../components/booth/PhotoBooth";
import { dropSpareCord } from "../components/opening/cord";
import { useLight } from "../components/site/useLight";
import { usePageTitle } from "../hooks/usePageTitle";
import { useSite } from "../hooks/useSite";

/** The photo booth by itself, for whoever got a link to it. */
const BoothPage: React.FC = () => {
  useSite("new");
  useLight();
  usePageTitle("Photo booth");
  React.useEffect(dropSpareCord, []);

  return (
    <main>
      <PhotoBooth alone />
    </main>
  );
};

export default BoothPage;
