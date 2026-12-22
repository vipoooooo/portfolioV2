import React, { Suspense, lazy } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import NewSite from "./components/site/NewSite";

const LegacyApp = lazy(() => import("./legacy/LegacyApp"));

const Site: React.FC = () => {
  const { pathname } = useLocation();

  if (/^\/legacy(\/|$)/.test(pathname)) {
    return (
      <Suspense fallback={null}>
        <LegacyApp />
      </Suspense>
    );
  }
  return <NewSite />;
};

const App: React.FC = () => (
  <BrowserRouter>
    <Site />
  </BrowserRouter>
);

export default App;
