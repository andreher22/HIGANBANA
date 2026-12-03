import { generarSemana } from "@higanbana/engine";
import { SemanaPlanSchema, type SemanaPlan } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { leerCatalogo } from "../datos/catalogo";
import { leerPerfil } from "../datos/perfil";
import { decisionesDeProgresion, ejerciciosConDolorReciente } from "./progresion";

// Mismas propiedades en todas las ramas (ver apps/api/src/validar.ts).
export type ResultadoPlan =
  | { ok: true; id: number; plan: SemanaPlan; avisos: string[]; error?: never; seguridad?: never }
  | { ok: false; error: "cuestionario_incompleto"; id?: never; plan?: never; avisos?: never; seguridad?: never }
  | { ok: false; error: "sin_rutina"; seguridad: unknown; id?: never; plan?: never; avisos?: never };

/**
 * Lee perfil, preferencias y catálogo, llama al motor y guarda el resultado en `planes`.
 * Si ya existe el plan de esa semana y no se pide regenerar, devuelve el guardado.
 */
export async function obtenerPlan(
  db: SupabaseClient,
  usuarioId: string,
  semana: string,
  { regenerar = false } = {},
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

  const { preferencias, seguridad, zonasDolor } = await leerPerfil(db, usuarioId);
  if (!preferencias || !seguridad) return { ok: false, error: "cuestionario_incompleto" };

  // Lo que ya registró la usuaria cambia la semana: progresión doble, regresión (P3)
  // y ejercicios con dolor reciente (D5).
  const catalogo = await leerCatalogo(db);
  const [decisiones, evitar] = await Promise.all([
    decisionesDeProgresion(db, usuarioId, catalogo),
    ejerciciosConDolorReciente(db, usuarioId),
  ]);
  const con = (d: string) => decisiones.filter((x) => x.decision === d).map((x) => x.ejercicioId);

  const salida = generarSemana({
    usuarioId,
    semana,
    seguridad,
    preferencias,
    catalogo,
    zonasDolor,
    subirVariante: con("subir_variante"),
    bajarVariante: con("bajar_variante"),
    evitar,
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
