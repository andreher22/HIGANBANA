import type { SemanaPlan } from "@higanbana/shared";
import { ejercicio, NOMBRE_DIA, NOMBRE_TIPO } from "../../lib/catalogo";
import "./Rutinas.css";

/** Resumen de la semana: qué días toca y qué ejercicios lleva cada bloque. */
export function Semana({ plan, hoy }: { plan: SemanaPlan; hoy?: number }) {
  return (
    <ol className="semana">
      {plan.sesiones
        .slice()
        .sort((a, b) => a.dia - b.dia)
        .map((s) => (
          <li key={s.dia} className="semana__dia tarjeta" data-hoy={s.dia === hoy}>
            <div className="semana__encabezado">
              <strong>{NOMBRE_DIA[s.dia]}</strong>
              <span className={`etiqueta etiqueta--${s.tipo}`}>{NOMBRE_TIPO[s.tipo]}</span>
              {s.dia === hoy && <span className="etiqueta etiqueta--hoy">Hoy</span>}
            </div>
            <ul className="semana__ejercicios">
              {s.ejercicios.map((x, i) => (
                <li key={`${x.ejercicioId}-${i}`}>
                  <span className={`bloque bloque--${x.bloque}`}>{x.bloque}</span>
                  {ejercicio(x.ejercicioId)?.nombre ?? `Ejercicio ${x.ejercicioId}`}
                </li>
              ))}
            </ul>
          </li>
        ))}
    </ol>
  );
}
