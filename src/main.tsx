import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/app";
import { initI18n } from "@/lib/i18n";
import { initPreferences } from "@/lib/preferences";
import "./index.css";

initPreferences();
initI18n();

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root missing");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
