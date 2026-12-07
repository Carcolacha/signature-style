import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@carcolacha/signature-style/css";
import "@carcolacha/signature-style/wc";
import "./src/styles/motion-compat.css";
import "./src/styles/v5.css";
import "./src/styles/aesthetics.css";
import App from "./src/App.js";

const rootEl = document.getElementById("root");
if (rootEl !== null) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
