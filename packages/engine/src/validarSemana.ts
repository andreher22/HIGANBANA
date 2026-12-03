import { PATRONES_FUERZA, type Ejercicio, type SesionPlan } from "@higanbana/shared";

/** Tope aproximado de series por patrón a la semana (plan, fase 3: "unas 10 series por músculo"). */
export const TOPE_SERIES_SEMANA = 10;

export type ResultadoValidacion = { sesiones: SesionPlan[]; avisos: string[] };

/**
 * Paso 7: revisa que ningún patrón falte en las sesiones de fuerza y que no se
 * pase el tope de series por patrón. Si se pasa, quita series y después ejercicios
 * de C y B (nunca del bloque A).
 */
export function validarSemana(
  sesiones: readonly SesionPlan[],
  catalogo: readonly Ejercicio[],
): ResultadoValidacion {
  const porId = new Map(catalogo.map((e) => [e.id, e]));
  const copia: SesionPlan[] = sesiones.map((s) => ({
    ...s,
    ejercicios: s.ejercicios.map((x) => ({ ...x })),
  }));
  const avisos: string[] = [];

  for (const s of copia.filter((x) => x.tipo === "fuerza")) {
    const patrones = new Set(
      s.ejercicios.filter((x) => x.bloque === "A").map((x) => porId.get(x.ejercicioId)?.patron),
    );
    for (const p of PATRONES_FUERZA) {
      if (!patrones.has(p)) avisos.push(`dia ${s.dia}: falta el patrón ${p}`);
    }
  }

  const contar = () => {
    const total = new Map<string, number>();
    for (const s of copia) {
      for (const x of s.ejercicios) {
        const p = porId.get(x.ejercicioId)?.patron;
        if (p && p !== "movilidad" && p !== "cardio") total.set(p, (total.get(p) ?? 0) + x.series);
      }
    }
    return total;
  };

  for (const [patron] of contar()) {
    // Recorta de C a B, una serie a la vez, sin bajar de 1.
    for (const bloque of ["C", "B"] as const) {
      for (const s of copia) {
        for (const x of s.ejercicios) {
          while (
            (contar().get(patron) ?? 0) > TOPE_SERIES_SEMANA &&
            x.bloque === bloque &&
            x.series > 1 &&
            porId.get(x.ejercicioId)?.patron === patron
          ) {
            x.series -= 1;
          }
        }
      }
    }
    // Si con 1 serie sigue pasado, quita ejercicios de C y B de ese patrón (de la última sesión hacia atrás).
    for (const bloque of ["C", "B"] as const) {
      for (const s of [...copia].reverse()) {
        while ((contar().get(patron) ?? 0) > TOPE_SERIES_SEMANA) {
          const i = s.ejercicios.findIndex(
            (x) => x.bloque === bloque && porId.get(x.ejercicioId)?.patron === patron,
          );
          if (i === -1) break;
          s.ejercicios.splice(i, 1);
        }
      }
    }
    if ((contar().get(patron) ?? 0) > TOPE_SERIES_SEMANA) {
      avisos.push(`el patrón ${patron} pasa de ${TOPE_SERIES_SEMANA} series a la semana`);
    }
  }

  return { sesiones: copia, avisos };
}
