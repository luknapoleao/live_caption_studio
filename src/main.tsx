/**
 * Entrypoint do React.
 *
 * A rota /overlay e independente (sem sidebar) — consumida pelo Browser
 * Source do vMix. As demais rotas usam o layout principal com dashboard.
 */
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import App from "./App";
import { OverlayPage } from "@/pages/OverlayPage";
import { AppProvider, SettingsProvider } from "@/context";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/overlay" element={<OverlayPage />} />
          <Route
            path="/*"
            element={
              <AppProvider>
                <App />
              </AppProvider>
            }
          />
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  </React.StrictMode>
);
