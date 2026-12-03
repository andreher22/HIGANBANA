import { progresar, RIR_POR_DIFICULTAD, type Decision } from "@higanbana/engine";
import type { Ejercicio } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Las primeras 2 semanas se pide marcar la dificultad, pero no se progresa con ella (estudio, P4). */
export const DIAS_APRENDIZAJE = 14;

type FilaSerie = {
  ejercicio_id: number;
  sesion_id: number;
  reps: number;
  rir: number | null;
  creado_en: string;
};

export type DecisionEjercicio = { ejercicioId: number; decision: Decision };

/**
 * Para cada ejercicio, aplica la progresión doble a la sesión más reciente
 * en que se registró. Devuelve la decisión por ejercicio.
 */
export async function decisionesDeProgresion(
  db: SupabaseClient,
  usuarioId: string,
  catalogo: readonly Ejercicio[],
  hoy: Date = new Date(),
): Promise<DecisionEjercicio[]> {
  const { data, error } = await db
    .from("series_registradas")
    .select("ejercicio_id, sesion_id, reps, rir, creado_en")
    .eq("usuario_id", usuarioId)
    .order("creado_en", { ascending: true })
    .limit(2000);
  if (error) throw error;
  const filas = (data ?? []) as FilaSerie[];
  if (!filas.length) return [];

  const primera = new Date(filas[0]?.creado_en ?? hoy);
  const enAprendizaje = hoy.getTime() - primera.getTime() < DIAS_APRENDIZAJE * 86_400_000;

  const ultimaSesion = new Map<number, number>();
  for (const f of filas) ultimaSesion.set(f.ejercicio_id, f.sesion_id);

  const maxReps = new Map(catalogo.map((e) => [e.id, e.dosis.max]));
  const resultado: DecisionEjercicio[] = [];
  for (const [ejercicioId, sesionId] of ultimaSesion) {
    const series = filas.filter((f) => f.ejercicio_id === ejercicioId && f.sesion_id === sesionId);
    const rirReal = Math.min(...series.map((s) => s.rir ?? RIR_POR_DIFICULTAD.bien));
    let decision = progresar(maxReps.get(ejercicioId) ?? 12, { reps: series.map((s) => s.reps), rirReal });
    if (enAprendizaje && decision === "subir_variante") decision = "subir_reps";
    resultado.push({ ejercicioId, decision });
  }
  return resultado;
}
