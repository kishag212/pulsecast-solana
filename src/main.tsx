import "./polyfills";
import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

void import("./App").then(({ default: App }) => {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
