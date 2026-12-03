import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { MensajeError, Pantalla } from "../../components/Pantalla";
import { supabase } from "../../lib/supabase";

export function Registro() {
  const navegar = useNavigate();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [mayor, setMayor] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!mayor) return setError("Higanbana es solo para personas de 18 años o más.");
    if (contrasena.length < 8) return setError("La contraseña necesita al menos 8 caracteres.");
    setEnviando(true);
    const { error: err } = await supabase.auth.signUp({
      email: correo,
      password: contrasena,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setEnviando(false);
    if (err) return setError(traducirError(err.message));
    navegar("/revisa-tu-correo", { state: { correo } });
  }

  return (
    <Pantalla titulo="Crea tu cuenta" volver="/">
      <p className="texto-tenue">
        Antes de registrarte, lee el <Link to="/aviso-de-privacidad">aviso de privacidad</Link> y
        los <Link to="/terminos">términos de uso</Link>.
      </p>
      <form className="formulario" onSubmit={enviar} noValidate>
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
            autoComplete="new-password"
            minLength={8}
            required
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            aria-describedby="ayuda-contrasena"
          />
          <span id="ayuda-contrasena" className="campo__ayuda">
            Mínimo 8 caracteres.
          </span>
        </div>
        <label className="casilla">
          <input type="checkbox" checked={mayor} onChange={(e) => setMayor(e.target.checked)} />
          <span>Tengo 18 años o más.</span>
        </label>
        <MensajeError>{error}</MensajeError>
        <button className="boton boton--bloque" disabled={enviando}>
          {enviando ? "Creando cuenta…" : "Crear cuenta"}
        </button>
      </form>
      <p className="texto-tenue">
        ¿Ya tienes cuenta? <Link to="/entrar">Entra aquí</Link>
      </p>
    </Pantalla>
  );
}

export function traducirError(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Ese correo ya tiene cuenta. Intenta entrar.";
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("email not confirmed"))
    return "Primero confirma tu correo: revisa tu bandeja de entrada.";
  if (m.includes("password")) return "La contraseña no cumple los requisitos (mínimo 8 caracteres).";
  if (m.includes("rate limit")) return "Demasiados intentos. Espera un momento.";
  return "Algo salió mal. Intenta de nuevo.";
}
