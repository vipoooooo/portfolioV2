import React, { Suspense, lazy } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";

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
  return <p>New site</p>;
};

const App: React.FC = () => (
  <BrowserRouter>
    <Site />
  </BrowserRouter>
);

export default App;
