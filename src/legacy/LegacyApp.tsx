import React from "react";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { theme } from "./theme/theme";
import Layout from "./components/layout/Layout";
import AppRoutes from "./routes/AppRoutes";
import { useSite } from "../hooks/useSite";

const LegacyApp: React.FC = () => {
  useSite("legacy");

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Layout>
        <AppRoutes />
      </Layout>
    </ThemeProvider>
  );
};

export default LegacyApp;
