// Stylesheets are bundled by Vite.
import "../assets/css/styles.css";
import "../assets/css/modern.css";
import "../assets/css/volunteers.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("React root element was not found.");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
