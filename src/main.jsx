import React from "react";
import { createRoot } from "react-dom/client";
import App from "./AuthApp.jsx";
import "./styles.css";
import "./site/theme.css";
import "./site/polish.css";
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
