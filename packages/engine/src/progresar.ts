export type Resultado = { reps: number[]; rirReal: number };
export type Decision = "subir_variante" | "subir_reps" | "mantener";

/**
 * Paso 9: progresión doble. Si todas las series llegaron al tope del rango con
 * margen (2 o más en reserva), toca la variante más difícil de la familia.
 */
export function progresar(repsMax: number, r: Resultado): Decision {
  const todasAlTope = r.reps.length > 0 && r.reps.every((n) => n >= repsMax);
  if (todasAlTope && r.rirReal >= 2) return "subir_variante";
  if (r.rirReal >= 2) return "subir_reps";
  return "mantener";
}

/** "¿Qué tan difícil fue?" → repeticiones en reserva (plan, fase 4). */
export const RIR_POR_DIFICULTAD = { facil: 3, bien: 2, dificil: 1, no_pude_mas: 0 } as const;
export type Dificultad = keyof typeof RIR_POR_DIFICULTAD;
