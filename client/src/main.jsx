import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 2500,
          style: {
            fontSize: "14px",
            borderRadius: "6px",
            padding: "10px 14px",
            color: "#0a0a0a",
            border: "1px solid #e4e4e7",
            boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
          },
          success: { iconTheme: { primary: "#15803d", secondary: "#ffffff" } },
          error: { iconTheme: { primary: "#b91c1c", secondary: "#ffffff" } },
        }}
      />

      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
