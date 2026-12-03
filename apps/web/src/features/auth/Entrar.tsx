import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { MensajeError, Pantalla } from "../../components/Pantalla";
import { supabase } from "../../lib/supabase";
import { traducirError } from "./Registro";

export function Entrar() {
  const navegar = useNavigate();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setEnviando(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: correo,
      password: contrasena,
    });
    setEnviando(false);
    if (err) return setError(traducirError(err.message));
    navegar("/app");
  }

  return (
    <Pantalla titulo="Entra a tu cuenta" volver="/">
      <form className="formulario" onSubmit={enviar}>
        <div className="campo">
          <label htmlFor="correo">Correo</label>
          <input
            id="correo"
            type="email"
            autoComplete="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="contrasena">Contraseña</label>
          <input
            id="contrasena"
            type="password"
            autoComplete="current-password"
            required
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
        </div>
        <MensajeError>{error}</MensajeError>
        <button className="boton boton--bloque" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <p className="texto-tenue">
        ¿No tienes cuenta? <Link to="/registro">Créala aquí</Link>
      </p>
    </Pantalla>
  );
}

export function RevisaTuCorreo() {
  return (
    <Pantalla titulo="Revisa tu correo" volver="/entrar">
      <p>
        Te mandamos un enlace para confirmar tu cuenta. Ábrelo desde este mismo dispositivo y
        regresarás a Higanbana con tu sesión iniciada.
      </p>
      <p className="texto-tenue">¿No llegó? Revisa la carpeta de spam o promociones.</p>
      <Link to="/entrar" className="boton boton--secundario">
        Ya lo confirmé, quiero entrar
      </Link>
    </Pantalla>
  );
}
