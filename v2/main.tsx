import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./src/styles/signature-v2.css";
import { App } from "./src/App";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
