import { necesitaRegresion, progresar, RIR_POR_DIFICULTAD, type Decision } from "@higanbana/engine";
import type { Ejercicio } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Las primeras 2 semanas se pide marcar la dificultad, pero no se progresa con ella (estudio, P4). */
export const DIAS_APRENDIZAJE = 14;
/** Un ejercicio con dolor reportado no se ofrece durante estos días (D5). */
export const DIAS_SIN_EJERCICIO_CON_DOLOR = 14;

type FilaSerie = {
  ejercicio_id: number;
  sesion_id: number;
  reps: number;
  rir: number | null;
  creado_en: string;
};

export type DecisionEjercicio = { ejercicioId: number; decision: Decision | "bajar_variante" };

/**
 * Para cada ejercicio: regresión si las dos últimas sesiones quedaron bajo el mínimo (P3);
 * si no, progresión doble con la sesión más reciente.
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

  // Por ejercicio: sesiones en orden (de la más reciente a la más antigua) con sus series.
  const porEjercicio = new Map<number, Map<number, FilaSerie[]>>();
  for (const f of filas) {
    const sesiones = porEjercicio.get(f.ejercicio_id) ?? new Map<number, FilaSerie[]>();
    sesiones.set(f.sesion_id, [...(sesiones.get(f.sesion_id) ?? []), f]);
    porEjercicio.set(f.ejercicio_id, sesiones);
  }

  const dosis = new Map(catalogo.map((e) => [e.id, e.dosis]));
  const resultado: DecisionEjercicio[] = [];
  for (const [ejercicioId, sesiones] of porEjercicio) {
    const recientes = [...sesiones.values()].reverse();
    const ultima = recientes[0] ?? [];
    const d = dosis.get(ejercicioId);
    if (d && necesitaRegresion(d.min, recientes.map((series) => series.map((s) => s.reps)))) {
      resultado.push({ ejercicioId, decision: "bajar_variante" });
      continue;
    }
    const rirReal = Math.min(...ultima.map((s) => s.rir ?? RIR_POR_DIFICULTAD.bien));
    let decision = progresar(d?.max ?? 12, { reps: ultima.map((s) => s.reps), rirReal });
    if (enAprendizaje && decision === "subir_variante") decision = "subir_reps";
    resultado.push({ ejercicioId, decision });
  }
  return resultado;
}

/** Ejercicios con dolor reportado en los últimos días (D5). */
export async function ejerciciosConDolorReciente(
  db: SupabaseClient,
  usuarioId: string,
  hoy: Date = new Date(),
): Promise<number[]> {
  const desde = new Date(hoy.getTime() - DIAS_SIN_EJERCICIO_CON_DOLOR * 86_400_000).toISOString();
  const { data, error } = await db
    .from("dolor_reportado")
    .select("ejercicio_id")
    .eq("usuario_id", usuarioId)
    .gte("creado_en", desde);
  if (error) throw error;
  return [...new Set((data ?? []).map((f) => Number(f.ejercicio_id)))];
}
