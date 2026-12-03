import { useEffect, useState } from "react";
import { MarcoApp } from "../../components/MarcoApp";
import { Cargando, MensajeError } from "../../components/Pantalla";
import { api } from "../../lib/api";
import "./Progreso.css";

type RespuestaProgreso = {
  semanas: { semana: string; dias: number }[];
  totalDias: number;
  rachaSemanas: number;
  subieronDeVariante: { ejercicioId: number; nombre: string }[];
};

/** Progreso sin báscula: días completados, racha de semanas y ejercicios que subieron. */
export function Progreso() {
  const [datos, setDatos] = useState<RespuestaProgreso | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .get<RespuestaProgreso>("/progreso")
      .then(setDatos)
      .catch(() => setError("No pudimos cargar tu progreso."));
  }, []);

  return (
    <MarcoApp titulo="Progreso">
      <h2>Tu progreso</h2>
      <MensajeError>{error}</MensajeError>
      {!datos ? (
        !error && <Cargando />
      ) : (
        <>
          <div className="progreso__cifras">
            <div className="tarjeta progreso__cifra">
              <span className="progreso__numero" data-testid="total-dias">
                {datos.totalDias}
              </span>
              <span>{datos.totalDias === 1 ? "día completado" : "días completados"}</span>
            </div>
            <div className="tarjeta progreso__cifra">
              <span className="progreso__numero">{datos.rachaSemanas}</span>
              <span>{datos.rachaSemanas === 1 ? "semana seguida" : "semanas seguidas"}</span>
            </div>
          </div>

          <section className="tarjeta">
            <h3>Días por semana</h3>
            {datos.semanas.length === 0 ? (
              <p className="texto-tenue">Cuando termines tu primer bloque A, aparecerá aquí.</p>
            ) : (
              <ul className="progreso__semanas">
                {datos.semanas.map((s) => (
                  <li key={s.semana}>
                    <span>Semana {s.semana.split("-W")[1]}</span>
                    <span className="progreso__barra" aria-hidden="true">
                      {Array.from({ length: 7 }, (_, i) => (
                        <span key={i} data-lleno={i < s.dias} />
                      ))}
                    </span>
                    <span>
                      {s.dias} {s.dias === 1 ? "día" : "días"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="tarjeta">
            <h3>Listos para subir de variante</h3>
            {datos.subieronDeVariante.length === 0 ? (
              <p className="texto-tenue">
                Cuando hagas todas las series al tope del rango con margen, el ejercicio sube a su
                variante más difícil.
              </p>
            ) : (
              <ul>
                {datos.subieronDeVariante.map((e) => (
                  <li key={e.ejercicioId}>{e.nombre}</li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </MarcoApp>
  );
}
