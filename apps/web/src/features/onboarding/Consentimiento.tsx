import { VERSION_AVISO } from "@higanbana/shared";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { MensajeError, Pantalla } from "../../components/Pantalla";
import { api } from "../../lib/api";
import { useSesion } from "../../lib/sesion";

export function Consentimiento() {
  const navegar = useNavigate();
  const { recargarYo } = useSesion();
  const [aviso, setAviso] = useState(false);
  const [salud, setSalud] = useState(false); // sin marcar por defecto
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!aviso) return setError("Para usar Higanbana necesitas aceptar el aviso de privacidad.");
    setEnviando(true);
    try {
      await api.post("/consentimientos", {
        avisoPrivacidad: true,
        datosSalud: salud,
        version: VERSION_AVISO,
      });
      await recargarYo();
      navegar("/app");
    } catch {
      setError("No pudimos guardar tu respuesta. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla titulo="Tu privacidad">
      <p>
        Higanbana es gratuita y no vende tus datos. Cada persona solo puede ver su propia
        información.
      </p>
      <form className="formulario" onSubmit={enviar}>
        <label className="casilla">
          <input type="checkbox" checked={aviso} onChange={(e) => setAviso(e.target.checked)} />
          <span>
            Leí y acepto el{" "}
            <Link to="/aviso-de-privacidad" target="_blank">
              aviso de privacidad
            </Link>{" "}
            (versión {VERSION_AVISO}).
          </span>
        </label>

        <div className="tarjeta">
          <label className="casilla">
            <input type="checkbox" checked={salud} onChange={(e) => setSalud(e.target.checked)} />
            <span>
              <strong>Doy mi consentimiento expreso</strong> para que Higanbana trate mis datos de
              salud (preguntas de seguridad, sueño y cómo me siento) solo para armar y ajustar mi
              rutina.
            </span>
          </label>
          <p className="campo__ayuda">
            Son datos sensibles. Sin este permiso puedes tener tu cuenta, pero no podemos revisar
            que sea seguro empezar ni generarte una rutina. Puedes retirarlo cuando quieras desde
            tu perfil.
          </p>
        </div>

        <MensajeError>{error}</MensajeError>
        <button className="boton boton--bloque" disabled={enviando}>
          {enviando ? "Guardando…" : "Continuar"}
        </button>
      </form>
    </Pantalla>
  );
}

/** Si la usuaria no dio el consentimiento de salud, se le explica y puede darlo. */
export function SinConsentimientoSalud() {
  const { recargarYo, salir } = useSesion();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function dar() {
    setEnviando(true);
    try {
      await api.post("/consentimientos", {
        avisoPrivacidad: true,
        datosSalud: true,
        version: VERSION_AVISO,
      });
      await recargarYo();
    } catch {
      setError("No pudimos guardar tu respuesta. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla titulo="Falta un permiso">
      <p>
        Para armar tu rutina necesitamos hacerte 5 preguntas de seguridad sobre tu salud. Son datos
        sensibles y solo los guardamos con tu consentimiento expreso.
      </p>
      <p className="texto-tenue">
        Sin ese permiso no guardamos ningún dato de salud, y tampoco podemos generarte una rutina.
      </p>
      <MensajeError>{error}</MensajeError>
      <div className="acciones">
        <button className="boton" onClick={dar} disabled={enviando}>
          Doy mi consentimiento
        </button>
        <button className="boton boton--secundario" onClick={() => void salir()}>
          Salir
        </button>
      </div>
    </Pantalla>
  );
}
