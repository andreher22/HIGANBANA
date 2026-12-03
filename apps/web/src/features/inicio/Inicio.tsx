import { Marca } from "../../components/Marca";
import "./Inicio.css";

export function Inicio() {
  return (
    <main className="inicio">
      <section className="inicio__hero">
        <Marca tamano="grande" />
        <p className="inicio__lema">
          Rutinas en casa por bloques. <strong>Con el bloque A ya cuenta el día.</strong>
        </p>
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
      </section>
    </main>
  );
}
