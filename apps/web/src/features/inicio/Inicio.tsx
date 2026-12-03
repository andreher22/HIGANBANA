import { Link, Navigate } from "react-router";
import { Marca } from "../../components/Marca";
import { useSesion } from "../../lib/sesion";
import "./Inicio.css";

export function Inicio() {
  const { sesion, cargando } = useSesion();
  // Al volver del enlace de confirmación del correo, la sesión ya existe.
  if (!cargando && sesion) return <Navigate to="/app" replace />;

  return (
    <main className="inicio">
      <section className="inicio__hero">
        <Marca tamano="grande" />
        <p className="inicio__lema">
          Rutinas en casa por bloques. <strong>Con el bloque A ya cuenta el día.</strong>
        </p>
        <div className="acciones inicio__acciones">
          <Link to="/registro" className="boton">
            Crear cuenta gratis
          </Link>
          <Link to="/entrar" className="boton boton--secundario">
            Ya tengo cuenta
          </Link>
        </div>
      </section>
      <section className="contenedor inicio__cuerpo">
        <ul className="inicio__puntos">
          <li>
            <span className="inicio__bloque">A</span> Lo indispensable, unos 15 minutos.
          </li>
          <li>
            <span className="inicio__bloque inicio__bloque--b">B</span> Complementario, si tienes
            más tiempo.
          </li>
          <li>
            <span className="inicio__bloque inicio__bloque--c">C</span> Extra, para los días con
            energía.
          </li>
        </ul>
        <p className="aviso-medico">
          Higanbana da orientación general y no sustituye a un profesional de la salud.
        </p>
        <p className="texto-tenue">
          <Link to="/aviso-de-privacidad">Aviso de privacidad</Link> ·{" "}
          <Link to="/terminos">Términos de uso</Link>
        </p>
      </section>
    </main>
  );
}
