import React from "react";
import { Route, Routes, useParams, type Location } from "react-router-dom";
import HomePage from "../../pages/HomePage";
import NotFoundPage from "../../pages/NotFoundPage";
import ProjectPage from "../../pages/ProjectPage";
import { partAt } from "./parts";

const ProjectRoute: React.FC = () => <ProjectPage id={useParams().id} />;

const SiteRoutes: React.FC<{ location: Location }> = ({ location }) => {
  const part = partAt(location.pathname);
  // One page for its three addresses, so that nothing on it starts over.
  if (part >= 0) return <HomePage part={part} />;
  return (
    <Routes location={location}>
      <Route path="/project/:id" element={<ProjectRoute />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default SiteRoutes;
