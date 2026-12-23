// Stylesheets are bundled by Vite.
import "../assets/css/styles.css";
import "../assets/css/modern.css";
import "../assets/css/about.css";
import "../assets/css/ministries.css";
import "../assets/css/youth.css";
import "../assets/css/pastors.css";
import "../assets/css/watch.css";
import "../assets/css/contact.css";
import "../assets/css/visit.css";
import "../assets/css/branches.css";
import "../assets/css/experience.css";
import "../assets/css/glitter.css";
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
