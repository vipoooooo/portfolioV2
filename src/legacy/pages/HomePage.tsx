import React from "react";
import HeroSection from "../components/home/HeroSection";
import ProjectsGrid from "../components/home/ProjectsGrid";
import HomePageLayout from "../components/layout/HomePageLayout";
import { usePageTitle } from "../../hooks/usePageTitle";

const HomePage: React.FC = () => {
  usePageTitle();

  return (
    <HomePageLayout>
      <HeroSection />
      <ProjectsGrid />
    </HomePageLayout>
  );
};

export default HomePage;
