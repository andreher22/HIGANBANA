import { Link } from "react-router";
import { Pantalla } from "../../components/Pantalla";
import "./Legal.css";

/** Términos de uso cortos (plan, fase 5). Borrador: revisar con alguien de derecho. */
export function Terminos() {
  return (
    <Pantalla titulo="Términos de uso" volver="/">
      <p className="aviso-medico">Versión borrador 0.1. Se revisan antes del lanzamiento público.</p>
      <article className="legal">
        <h2>1. Quién puede usar Higanbana</h2>
        <p>Solo personas de 18 años o más.</p>
        <h2>2. Es gratuita</h2>
        <p>Higanbana no cobra por usarla y no vende ni renta tus datos.</p>
        <h2>3. No es consejo médico</h2>
        <p>
          Higanbana da orientación general de entrenamiento y no sustituye la consulta con un
          profesional de la salud. No diagnostica, no da tratamiento y no hace planes de
          nutrición. Si sientes dolor punzante, dolor en una articulación, dolor en el pecho,
          mareo o falta de aire, deja de entrenar y busca atención.
        </p>
        <h2>4. Sin garantía</h2>
        <p>
          La app se ofrece "tal cual", sin garantía de resultados ni de que funcione sin
          interrupciones. Tú decides cuándo y cómo entrenar.
        </p>
        <h2>5. Tu cuenta y tus datos</h2>
        <p>
          Puedes descargar tus datos o borrar tu cuenta cuando quieras desde tu perfil. El uso de
          tus datos está en el <Link to="/aviso-de-privacidad">aviso de privacidad</Link>.
        </p>
        <h2>6. Cambios</h2>
        <p>Si estos términos cambian, te avisaremos dentro de la app.</p>
      </article>
    </Pantalla>
  );
}
