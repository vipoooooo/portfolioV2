import React from "react";
import { Route, Routes, type Location } from "react-router-dom";
import AboutPage from "../../pages/AboutPage";
import NotFoundPage from "../../pages/NotFoundPage";

const SiteRoutes: React.FC<{ location: Location }> = ({ location }) => (
  <Routes location={location}>
    <Route path="/about" element={<AboutPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);

export default SiteRoutes;
