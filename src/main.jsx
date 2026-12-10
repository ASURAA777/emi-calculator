import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/jost";
import EmiCalculator from "./EmiCalculator.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <EmiCalculator />
  </StrictMode>
);
