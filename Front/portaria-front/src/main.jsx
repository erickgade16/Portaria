import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { ModoCorProvider } from "./theme/ModoCor";

import "./theme/cores.css";

import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ModoCorProvider>
      <AuthProvider>
        <ErrorBoundary tela>
          <App />
        </ErrorBoundary>
      </AuthProvider>
    </ModoCorProvider>
  </React.StrictMode>
);