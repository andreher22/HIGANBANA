import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { Marca } from "./Marca";
import "./MarcoApp.css";

/** Marco de la app con sesión: barra arriba y menú abajo (pensado para el pulgar). */
export function MarcoApp({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="marco">
      <header className="marco__barra">
        <Marca />
      </header>
      <main className="contenedor marco__cuerpo">
        <h1 className="sr-only">{titulo}</h1>
        {children}
      </main>
      <nav className="marco__menu" aria-label="Menú principal">
        <NavLink to="/app" end>
          <span aria-hidden="true">◉</span>Hoy
        </NavLink>
        <NavLink to="/app/semana">
          <span aria-hidden="true">▦</span>Semana
        </NavLink>
        <NavLink to="/app/progreso">
          <span aria-hidden="true">✦</span>Progreso
        </NavLink>
        <NavLink to="/app/perfil">
          <span aria-hidden="true">☺</span>Perfil
        </NavLink>
      </nav>
    </div>
  );
}
