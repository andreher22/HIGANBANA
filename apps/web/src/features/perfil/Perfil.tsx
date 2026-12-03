import { useState } from "react";
import { Link } from "react-router";
import { MarcoApp } from "../../components/MarcoApp";
import { MensajeError } from "../../components/Pantalla";
import { api } from "../../lib/api";
import { useSesion } from "../../lib/sesion";
import { supabase } from "../../lib/supabase";
import { Casillas, EQUIPO, LUGARES, ZONAS } from "../onboarding/Cuestionario";
import "./Perfil.css";

const OBJETIVOS: Record<string, string> = {
  empezar: "Empezar a moverme",
  fuerza: "Ganar fuerza",
  resistencia: "Tener más resistencia",
  bienestar: "Sentirme bien",
};

export function Perfil() {
  const { yo, recargarYo, salir } = useSesion();
  const pref = yo?.preferencias;
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);

  if (!yo || !pref) return null;

  async function cambiar(cambios: Record<string, unknown>) {
    setOcupado(true);
    setError("");
    try {
      const r = await api.patch<{ replanificada: boolean }>("/preferencias", cambios);
      await recargarYo();
      setMensaje(
        r.replanificada
          ? "Listo. Rearmamos tu semana con los cambios."
          : "Listo. Los cambios se aplican desde tu próxima semana.",
      );
    } catch {
      setError("No pudimos guardar el cambio.");
    } finally {
      setOcupado(false);
    }
  }

  async function exportar() {
    setOcupado(true);
    try {
      const datos = await api.get<unknown>("/cuenta/exportar");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "higanbana-mis-datos.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("No pudimos exportar tus datos.");
    } finally {
      setOcupado(false);
    }
  }

  async function retirarSalud() {
    const ok = window.confirm(
      "Se borrarán tus respuestas de seguridad y tus check-ins, y ya no podremos generar tu rutina. ¿Continuar?",
    );
    if (!ok) return;
    setOcupado(true);
    try {
      await api.delete("/consentimientos/datos-salud");
      await recargarYo();
    } catch {
      setError("No pudimos retirar el consentimiento.");
      setOcupado(false);
    }
  }

  async function borrarCuenta() {
    setOcupado(true);
    try {
      await api.delete("/cuenta");
      await supabase.auth.signOut();
      window.location.assign("/");
    } catch {
      setError("No pudimos borrar tu cuenta. Intenta de nuevo.");
      setOcupado(false);
    }
  }

  return (
    <MarcoApp titulo="Perfil">
      <h2>{yo.perfil?.nombre}</h2>
      <p className="texto-tenue perfil__correo">{yo.correo}</p>
      {mensaje && (
        <p className="aviso-ajuste" role="status">
          {mensaje}
        </p>
      )}
      <MensajeError>{error}</MensajeError>

      <section className="tarjeta perfil__seccion">
        <h3>Tu semana</h3>
        <p className="texto-tenue">Objetivo: {OBJETIVOS[pref.objetivo] ?? pref.objetivo}</p>
        <fieldset className="campo">
          <legend>Dónde entrenas</legend>
          <div className="opciones">
            {LUGARES.map((l) => (
              <label key={l.valor} className="opcion">
                <input
                  type="radio"
                  name="lugar"
                  checked={yo.perfil?.lugar === l.valor}
                  disabled={ocupado}
                  onChange={() => cambiar({ lugar: l.valor })}
                />
                <span>{l.texto}</span>
              </label>
            ))}
          </div>
          {yo.perfil?.lugar !== "casa" && (
            <span className="campo__ayuda">Las rutinas de gym llegan pronto; por ahora son de casa.</span>
          )}
        </fieldset>
        <fieldset className="campo">
          <legend>Qué tienes en casa</legend>
          <Casillas
            opciones={EQUIPO}
            valores={pref.equipo}
            deshabilitado={ocupado}
            alCambiar={(v) => cambiar({ equipo: v })}
          />
        </fieldset>
        <Selector
          titulo="Días por semana"
          valor={pref.diasPorSemana}
          opciones={[2, 3, 4, 5]}
          alCambiar={(v) => cambiar({ diasPorSemana: v })}
          deshabilitado={ocupado}
        />
        <Selector
          titulo="Minutos por sesión"
          valor={pref.minutos}
          opciones={[15, 30, 45]}
          alCambiar={(v) => cambiar({ minutos: v })}
          deshabilitado={ocupado}
        />
        <Selector
          titulo="Etapa de saltos"
          valor={pref.etapaSaltos}
          opciones={[0, 1, 2, 3]}
          alCambiar={(v) => cambiar({ etapaSaltos: v })}
          deshabilitado={ocupado}
        />
        <label className="casilla">
          <input
            type="checkbox"
            checked={pref.respira}
            disabled={ocupado}
            onChange={(e) => cambiar({ respira: e.target.checked })}
          />
          <span>
            Módulo Respira (opcional). Higanbana no es consejo médico: no se ofrece en embarazo ni
            con presión alta.
          </span>
        </label>
      </section>

      {yo.consentimientos.datosSalud && (
        <section className="tarjeta perfil__seccion">
          <h3>Zonas con dolor</h3>
          <p className="texto-tenue">
            Marca las que te duelen ahora. Quitamos o cambiamos los ejercicios que las cargan.
          </p>
          <Casillas
            opciones={ZONAS}
            valores={yo.zonasDolor as (typeof ZONAS)[number]["valor"][]}
            deshabilitado={ocupado}
            alCambiar={(v) => cambiar({ zonasDolor: v })}
          />
        </section>
      )}

      <section className="tarjeta perfil__seccion">
        <h3>Tus datos</h3>
        <p className="texto-tenue">
          Tienes derecho a acceder, rectificar, cancelar y oponerte al uso de tus datos.{" "}
          <Link to="/aviso-de-privacidad">Lee el aviso de privacidad.</Link>
        </p>
        <button className="boton boton--secundario" onClick={exportar} disabled={ocupado}>
          Descargar mis datos
        </button>
        {yo.consentimientos.datosSalud && (
          <button className="boton boton--secundario" onClick={retirarSalud} disabled={ocupado}>
            Retirar consentimiento de datos de salud
          </button>
        )}
        {!confirmarBorrar ? (
          <button
            className="boton boton--secundario perfil__peligro"
            onClick={() => setConfirmarBorrar(true)}
          >
            Borrar mi cuenta
          </button>
        ) : (
          <div className="perfil__confirmar" role="alertdialog" aria-labelledby="titulo-borrar">
            <p id="titulo-borrar">
              <strong>¿Borrar tu cuenta?</strong> Se eliminan todos tus datos y no se pueden
              recuperar.
            </p>
            <div className="acciones">
              <button className="boton" onClick={borrarCuenta} disabled={ocupado}>
                Sí, borrar todo
              </button>
              <button className="boton boton--secundario" onClick={() => setConfirmarBorrar(false)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      <button className="boton boton--secundario" onClick={() => void salir()}>
        Cerrar sesión
      </button>
    </MarcoApp>
  );
}

function Selector({
  titulo,
  valor,
  opciones,
  alCambiar,
  deshabilitado,
}: {
  titulo: string;
  valor: number;
  opciones: number[];
  alCambiar: (v: number) => void;
  deshabilitado: boolean;
}) {
  return (
    <fieldset className="campo">
      <legend>{titulo}</legend>
      <div className="opciones" style={{ gridTemplateColumns: `repeat(${opciones.length}, 1fr)` }}>
        {opciones.map((o) => (
          <label key={o} className="opcion">
            <input
              type="radio"
              name={titulo}
              checked={valor === o}
              disabled={deshabilitado}
              onChange={() => alCambiar(o)}
            />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
