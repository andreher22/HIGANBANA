import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { iniciarSentry } from "./lib/errores";
import { ProveedorSesion } from "./lib/sesion";
import "./styles/global.css";

void iniciarSentry();

const raiz = document.getElementById("root");
if (!raiz) throw new Error("No existe #root");

createRoot(raiz).render(
  <StrictMode>
    <BrowserRouter>
      <ProveedorSesion>
        <App />
      </ProveedorSesion>
    </BrowserRouter>
  </StrictMode>,
);
