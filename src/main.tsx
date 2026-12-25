import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import "./styles/main.css";

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById("root")!, {
  onUncaughtError(error) {
    const root = document.getElementById("root");
    if (root) root.textContent = "Σφάλμα εφαρμογής: " + (error instanceof Error ? error.message : String(error));
  }
}).render(
  <React.StrictMode><App /></React.StrictMode>
);