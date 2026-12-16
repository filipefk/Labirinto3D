import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Marca } from "./componentes/Marca";
import { Painel } from "./componentes/Painel";
import { Tabuleiro3D } from "./componentes/Tabuleiro3D";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Tabuleiro3D />
    <Marca />
    <Painel />
  </StrictMode>,
);
