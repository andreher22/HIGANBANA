import type { Checkin, Ejercicio, SesionPlan } from "@higanbana/shared";

export type AjusteDia =
  | { tipo: "completa" }
  | { tipo: "solo_bloque_a"; motivo: "poco_sueno" | "animo_bajo" };

/**
 * Paso 8: ajuste con el check-in del día (estudio, sección 5).
 * Menos de 6 h de sueño o ánimo bajo (1 o 2): solo el bloque A, con una serie
 * menos y sin ejercicios de impacto. El bloque A siempre se queda: nunca se cancela.
 */
export function ajustarDia(
  sesion: SesionPlan,
  checkin: Checkin | null,
  catalogo: readonly Ejercicio[],
): { sesion: SesionPlan; ajuste: AjusteDia } {
  if (!checkin) return { sesion, ajuste: { tipo: "completa" } };
  const pocoSueno = checkin.horasSueno < 6;
  const animoBajo = checkin.animo <= 2;
  if (!pocoSueno && !animoBajo) return { sesion, ajuste: { tipo: "completa" } };

  const impacto = new Map(catalogo.map((e) => [e.id, e.impacto]));
  const soloA = sesion.ejercicios.filter((x) => x.bloque === "A");
  const sinImpacto = soloA.filter((x) => (impacto.get(x.ejercicioId) ?? 0) === 0);
  const ejercicios = (sinImpacto.length ? sinImpacto : soloA).map((x) => ({
    ...x,
    series: Math.max(1, x.series - 1),
  }));

  return {
    sesion: { ...sesion, ejercicios },
    ajuste: { tipo: "solo_bloque_a", motivo: pocoSueno ? "poco_sueno" : "animo_bajo" },
  };
}
