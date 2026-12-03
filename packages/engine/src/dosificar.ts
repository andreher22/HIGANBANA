import type { EjercicioPlan } from "@higanbana/shared";
import type { EjercicioEnBloque } from "./armarBloques";

export type OpcionesDosis = {
  /** Nivel autopercibido 1 a 3. */
  nivel: number;
  /** Resultado "limitar_intensidad" del filtro de seguridad. */
  limitarIntensidad: boolean;
};

/**
 * Paso 6: series, rango y reserva de repeticiones (RIR).
 * Base: la dosis inicial de cada ficha. Principiantes terminan con 2 o 3 en
 * reserva; con peso corporal el objetivo es acercarse a 2 (estudio, secciones 1 y 6).
 */
export function dosificar({ ejercicio, bloque }: EjercicioEnBloque, o: OpcionesDosis): EjercicioPlan {
  let series = ejercicio.dosis.series;
  if (o.nivel >= 3 && bloque === "A") series += 1;
  let rir = o.nivel === 1 ? 3 : 2;
  if (o.limitarIntensidad) {
    series = Math.min(series, 2);
    rir = Math.max(rir, 2);
  }
  return {
    ejercicioId: ejercicio.id,
    bloque,
    series,
    repsMin: ejercicio.dosis.min,
    repsMax: ejercicio.dosis.max,
    unidad: ejercicio.dosis.unidad,
    porLado: ejercicio.dosis.porLado,
    rir,
  };
}
