import React from "react";
import { Route, Routes, useParams, type Location } from "react-router-dom";
import AboutPage from "../../pages/AboutPage";
import NotFoundPage from "../../pages/NotFoundPage";
import PlayPage from "../../pages/PlayPage";
import ProjectPage from "../../pages/ProjectPage";
import WorkPage from "../../pages/WorkPage";

const ProjectRoute: React.FC = () => <ProjectPage id={useParams().id} />;

const SiteRoutes: React.FC<{ location: Location }> = ({ location }) => (
  <Routes location={location}>
    <Route path="/" element={<WorkPage />} />
    <Route path="/project/:id" element={<ProjectRoute />} />
    <Route path="/play" element={<PlayPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);

export default SiteRoutes;
