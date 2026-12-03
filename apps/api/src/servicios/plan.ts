import { generarSemana } from "@higanbana/engine";
import { SemanaPlanSchema, type SemanaPlan } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { leerCatalogo } from "../datos/catalogo";
import { leerPerfil } from "../datos/perfil";

export type ResultadoPlan =
  | { ok: true; id: number; plan: SemanaPlan; avisos: string[] }
  | { ok: false; error: "cuestionario_incompleto" }
  | { ok: false; error: "sin_rutina"; seguridad: unknown };

/**
 * Lee perfil, preferencias y catálogo, llama al motor y guarda el resultado en `planes`.
 * Si ya existe el plan de esa semana y no se pide regenerar, devuelve el guardado.
 */
export async function obtenerPlan(
  db: SupabaseClient,
  usuarioId: string,
  semana: string,
  { regenerar = false, subirVariante = [] as number[] } = {},
): Promise<ResultadoPlan> {
  if (!regenerar) {
    const guardado = await db
      .from("planes")
      .select("id, plan")
      .eq("usuario_id", usuarioId)
      .eq("semana", semana)
      .maybeSingle();
    if (guardado.error) throw guardado.error;
    if (guardado.data) {
      return { ok: true, id: guardado.data.id, plan: SemanaPlanSchema.parse(guardado.data.plan), avisos: [] };
    }
  }

  const { preferencias, seguridad } = await leerPerfil(db, usuarioId);
  if (!preferencias || !seguridad) return { ok: false, error: "cuestionario_incompleto" };

  const salida = generarSemana({
    usuarioId,
    semana,
    seguridad,
    preferencias,
    catalogo: await leerCatalogo(db),
    subirVariante,
  });
  if (!salida.ok) return { ok: false, error: "sin_rutina", seguridad: salida.seguridad };

  const plan = SemanaPlanSchema.parse(salida.plan);
  const { data, error } = await db
    .from("planes")
    .upsert(
      { usuario_id: usuarioId, semana, version_reglas: plan.versionReglas, plan },
      { onConflict: "usuario_id,semana" },
    )
    .select("id")
    .single();
  if (error) throw error;
  return { ok: true, id: data.id, plan, avisos: salida.avisos };
}
