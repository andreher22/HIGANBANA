import type { Checkin, Ejercicio, SesionPlan } from "@higanbana/shared";

export type AjusteDia = (
  | { tipo: "completa" }
  | { tipo: "solo_bloque_a"; motivo: "poco_sueno" | "animo_bajo" }
) & {
  /** D2: tres noches seguidas con menos de 6 h → una serie menos y consejo de sueño. */
  suenoAcumulado?: boolean;
};

/** ¿Las últimas 3 noches (de la más reciente hacia atrás, en días seguidos) fueron de menos de 6 h? */
export function hayFaltaDeSuenoAcumulada(horasUltimasNoches: readonly number[]): boolean {
  return horasUltimasNoches.length >= 3 && horasUltimasNoches.slice(0, 3).every((h) => h < 6);
}

/**
 * Paso 8: ajuste con el check-in del día (estudio, sección 5).
 * Menos de 6 h de sueño o ánimo bajo (1 o 2): solo el bloque A, con una serie
 * menos y sin ejercicios de impacto. El bloque A siempre se queda: nunca se cancela.
 */
export function ajustarDia(
  sesion: SesionPlan,
  checkin: Checkin | null,
  catalogo: readonly Ejercicio[],
  { suenoAcumulado = false }: { suenoAcumulado?: boolean } = {},
): { sesion: SesionPlan; ajuste: AjusteDia } {
  const pocoSueno = checkin ? checkin.horasSueno < 6 : false;
  const animoBajo = checkin ? checkin.animo <= 2 : false;
  if (!pocoSueno && !animoBajo) {
    if (!suenoAcumulado) return { sesion, ajuste: { tipo: "completa" } };
    // D2 sin mala noche hoy: sesión completa, pero con una serie menos por ejercicio.
    return {
      sesion: { ...sesion, ejercicios: sesion.ejercicios.map((x) => ({ ...x, series: Math.max(1, x.series - 1) })) },
      ajuste: { tipo: "completa", suenoAcumulado: true },
    };
  }

  const impacto = new Map(catalogo.map((e) => [e.id, e.impacto]));
  const soloA = sesion.ejercicios.filter((x) => x.bloque === "A");
  const sinImpacto = soloA.filter((x) => (impacto.get(x.ejercicioId) ?? 0) === 0);
  const ejercicios = (sinImpacto.length ? sinImpacto : soloA).map((x) => ({
    ...x,
    series: Math.max(1, x.series - 1),
  }));

  return {
    sesion: { ...sesion, ejercicios },
    ajuste: {
      tipo: "solo_bloque_a",
      motivo: pocoSueno ? "poco_sueno" : "animo_bajo",
      ...(suenoAcumulado ? { suenoAcumulado: true } : {}),
    },
  };
}
