import { useState } from "react";
import { Pantalla } from "../../components/Pantalla";
import { useSesion } from "../../lib/sesion";
import type { ResultadoSeguridad } from "../../lib/tipos";
import { Cuestionario } from "./Cuestionario";

/** Qué ve la usuaria cuando el filtro de seguridad no permite una rutina automática. */
export function MensajeSeguridad({ resultado }: { resultado: ResultadoSeguridad }) {
  const { salir, yo } = useSesion();
  const [cambiando, setCambiando] = useState(false);

  if (cambiando) return <Cuestionario inicial={yo} alCancelar={() => setCambiando(false)} />;

  const acciones = (
    <div className="acciones">
      <button className="boton boton--secundario" onClick={() => setCambiando(true)}>
        Cambiar mis respuestas
      </button>
      <button className="boton boton--secundario" onClick={() => void salir()}>
        Salir
      </button>
    </div>
  );

  if (resultado.tipo === "consultar_profesional") {
    return (
      <Pantalla titulo="Antes de empezar, consulta">
        <p>
          Nos dijiste que sientes dolor en el pecho, mareo, falta de aire inusual o desmayos al
          hacer esfuerzo. Antes de entrenar, consulta a un profesional de la salud.
        </p>
        <p className="texto-tenue">
          Por eso no generamos una rutina automática. Si te equivocaste al contestar o ya tienes el
          visto bueno de un profesional, puedes cambiar tus respuestas.
        </p>
        <p className="aviso-medico">
          Si tienes dolor en el pecho en este momento, busca atención médica de inmediato.
        </p>
        {acciones}
      </Pantalla>
    );
  }
  if (resultado.tipo === "solo_caminar") {
    return (
      <Pantalla titulo="Cuídate primero">
        <p>
          En embarazo o en los 6 meses después de un parto, una rutina necesita revisión
          profesional. Higanbana no genera rutinas automáticas en esta etapa.
        </p>
        <p>
          Consulta a tu médico. Si te da el visto bueno, caminar a un ritmo cómodo suele ser una
          buena forma de mantenerte activa.
        </p>
        <p className="aviso-medico">
          Higanbana da orientación general y no sustituye a un profesional de la salud.
        </p>
        {acciones}
      </Pantalla>
    );
  }
  return (
    <Pantalla titulo="Solo para mayores de 18">
      <p>Higanbana es solo para personas de 18 años o más. No guardamos tus respuestas.</p>
      <button className="boton boton--secundario" onClick={() => void salir()}>
        Salir
      </button>
    </Pantalla>
  );
}
