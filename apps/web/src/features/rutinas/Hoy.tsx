import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { MarcoApp } from "../../components/MarcoApp";
import { Cargando, MensajeError } from "../../components/Pantalla";
import { api } from "../../lib/api";
import { ejercicio, NOMBRE_DIA, NOMBRE_TIPO } from "../../lib/catalogo";
import { useSesion } from "../../lib/sesion";
import { Checkin } from "./Checkin";
import type { RespuestaHoy } from "./tipos";
import "./Rutinas.css";

export function useHoy() {
  const [datos, setDatos] = useState<RespuestaHoy | null>(null);
  const [error, setError] = useState("");
  const cargar = useCallback(async () => {
    try {
      setDatos(await api.get<RespuestaHoy>("/hoy"));
      setError("");
    } catch {
      setError("No pudimos cargar tu sesión. Revisa tu conexión e intenta de nuevo.");
    }
  }, []);
  useEffect(() => {
    void cargar();
  }, [cargar]);
  return { datos, error, cargar };
}

const MENSAJE_AJUSTE = {
  poco_sueno: "Dormiste menos de 6 horas: hoy va solo el bloque A, con una serie menos.",
  animo_bajo: "Hoy te sientes con poca energía: va solo el bloque A, con una serie menos.",
};

export function Hoy() {
  const { yo } = useSesion();
  const { datos, error, cargar } = useHoy();

  if (error) {
    return (
      <MarcoApp titulo="Hoy">
        <MensajeError>{error}</MensajeError>
        <button className="boton" onClick={() => void cargar()}>
          Reintentar
        </button>
      </MarcoApp>
    );
  }
  if (!datos) {
    return (
      <MarcoApp titulo="Hoy">
        <Cargando texto="Armando tu día…" />
      </MarcoApp>
    );
  }

  const { sesion, registro, ajuste, checkin } = datos;
  const hechoA = registro?.bloquesHechos.includes("A") ?? false;

  return (
    <MarcoApp titulo="Hoy">
      <section className="hoy__saludo">
        <p className="texto-tenue">
          {NOMBRE_DIA[datos.dia]} · semana {datos.semana.split("-W")[1]}
        </p>
        <h2>Hola, {yo?.perfil?.nombre}</h2>
      </section>
      <AvisoGym />

      {!sesion ? (
        <div className="tarjeta">
          <h3>Hoy toca descanso</h3>
          <p className="texto-tenue">
            Descansar también es parte del plan.
            {datos.siguienteDia && ` Tu siguiente sesión es el ${NOMBRE_DIA[datos.siguienteDia]?.toLowerCase()}.`}
          </p>
          <div className="acciones">
            {datos.siguienteDia && (
              <Link to={`/app/sesion?dia=${datos.siguienteDia}`} className="boton">
                Adelantar la del {NOMBRE_DIA[datos.siguienteDia]?.toLowerCase()}
              </Link>
            )}
            <Link to="/app/semana" className="boton boton--secundario">
              Ver mi semana
            </Link>
          </div>
        </div>
      ) : (
        <>
          {!checkin && !hechoA && <Checkin alGuardar={cargar} />}

          {datos.suenoAcumulado && (
            <p className="aviso-ajuste" role="status">
              Llevas tres noches seguidas durmiendo menos de 6 horas, así que hoy va una serie
              menos por ejercicio. Un consejo: intenta acostarte y levantarte a la misma hora, y
              deja el celular un rato antes de dormir. Si el sueño sigue mal varias semanas,
              conviene consultar a un profesional de la salud.
            </p>
          )}
          {ajuste?.tipo === "solo_bloque_a" && (
            <p className="aviso-ajuste" role="status">
              {MENSAJE_AJUSTE[ajuste.motivo]} Entrenar suave también suma.
            </p>
          )}

          <div className="tarjeta hoy__sesion">
            <div className="semana__encabezado">
              <h3 style={{ margin: 0 }}>Sesión de hoy</h3>
              <span className={`etiqueta etiqueta--${sesion.tipo}`}>{NOMBRE_TIPO[sesion.tipo]}</span>
            </div>
            <p className="hoy__lema">
              <span className="bloque bloque--A">A</span>
              {hechoA ? "¡Listo! Con el A ya cuenta el día." : "Con el A ya cuenta el día."}
            </p>
            {(["A", "B", "C"] as const).map((b) => {
              const lista = sesion.ejercicios.filter((x) => x.bloque === b);
              if (!lista.length) return null;
              return (
                <div key={b} className="hoy__bloque">
                  <h4>
                    <span className={`bloque bloque--${b}`}>{b}</span>
                    {b === "A" ? "Indispensable" : b === "B" ? "Complementario" : "Extra"}
                    {registro?.bloquesHechos.includes(b) && <span className="etiqueta etiqueta--hecho">Hecho</span>}
                  </h4>
                  <ul className="semana__ejercicios">
                    {lista.map((x) => (
                      <li key={x.ejercicioId}>
                        {ejercicio(x.ejercicioId)?.nombre} ·{" "}
                        <span className="texto-tenue">
                          {x.series} × {x.repsMin === x.repsMax ? x.repsMin : `${x.repsMin}–${x.repsMax}`}
                          {x.unidad === "segundos" ? " s" : ""}
                          {x.porLado ? " por lado" : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            <Link to="/app/sesion" className="boton boton--bloque">
              {registro?.terminada ? "Ver sesión" : registro ? "Continuar sesión" : "Empezar"}
            </Link>
          </div>
        </>
      )}
      <p className="aviso-medico">
        Si sientes dolor punzante o dolor en una articulación, para. Higanbana no sustituye a un
        profesional de la salud.
      </p>
    </MarcoApp>
  );
}

/** v1.0: las rutinas son de casa. Si eligió gym, se le avisa. */
export function AvisoGym() {
  const { yo } = useSesion();
  if (!yo?.perfil || yo.perfil.lugar === "casa") return null;
  return (
    <p className="aviso-ajuste">
      Las rutinas de gym llegan pronto. Por ahora tu semana es para hacerla en casa.
    </p>
  );
}
