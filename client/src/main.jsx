import "./sync.js";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import LmsPanel from "./LmsPanel.jsx";

createRoot(document.getElementById("root")).render(
  <>
    <App />
    <LmsPanel />
  </>
);