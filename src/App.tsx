import React, { Suspense, lazy } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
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
    {/* Counts page visits in Vercel Analytics. Off while developing. */}
    {import.meta.env.PROD && <Analytics mode="production" />}
  </BrowserRouter>
);

export default App;
