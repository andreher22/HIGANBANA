import type { ReactNode } from "react";
import { Link } from "react-router";
import { Marca } from "./Marca";
import "./Pantalla.css";

type Props = { titulo: string; children: ReactNode; volver?: string };

/** Marco de las pantallas sin menú (registro, aviso, cuestionario). */
export function Pantalla({ titulo, children, volver }: Props) {
  return (
    <div className="pantalla">
      <header className="pantalla__barra">
        {volver ? (
          <Link to={volver} className="pantalla__volver" aria-label="Volver">
            ←
          </Link>
        ) : (
          <span />
        )}
        <Link to="/" aria-label="Higanbana, inicio">
          <Marca />
        </Link>
        <span />
      </header>
      <main className="contenedor pantalla__cuerpo">
        <h1>{titulo}</h1>
        {children}
      </main>
    </div>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="cargando" role="status" aria-live="polite">
      <img src="/lirio.png" alt="" className="cargando__lirio" />
      <span>{texto}</span>
    </div>
  );
}

export function MensajeError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mensaje-error" role="alert">
      {children}
    </p>
  );
}
