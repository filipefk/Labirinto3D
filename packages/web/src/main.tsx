import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Ajuda } from "./componentes/Ajuda";
import { Dicas } from "./componentes/Dicas";
import { Marca } from "./componentes/Marca";
import { Painel } from "./componentes/Painel";
import { Tabuleiro3D } from "./componentes/Tabuleiro3D";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Tabuleiro3D />
    <Marca />
    <Dicas />
    <Painel />
    <Ajuda />
  </StrictMode>,
);
